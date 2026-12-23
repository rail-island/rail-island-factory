// The runtime the transpiled factory code runs on (docs/guide/cpp-transpiler.md).
//
// The C++ the transpiler writes is the design's own TypeScript, statically typed:
// numbers are doubles, objects are structs, arrays are `Arr<T>*`, functions are
// `Fn<R(A...)>`. Everything a build allocates comes from a bump arena that lives
// as long as the build (`BuildScope`), so nothing is reference-counted, collected
// or freed one by one: a build ends by copying its triangles out (model.h) and
// dropping the arena whole. Every type that lives in an arena is trivially
// destructible; none of them owns memory outside it.
//
// JavaScript semantics kept here: Math.min/max propagate NaN, Math.round rounds a
// half up, ToInt32/ToUint32 wrap, `%` is fmod, an array read past its end is
// undefined (null for an object, NaN for a number), strings compare by content,
// a number prints as JavaScript prints it. The transcendental functions are V8's
// (jsmath.h), so a build is bit-identical to the JS model's.
//
// Generated code; no hand edits in a consumer's copy (it is imported as it stands).
#pragma once

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <functional>
#include <initializer_list>
#include <limits>
#include <new>
#include <stdexcept>
#include <string>
#include <string_view>
#include <type_traits>
#include <unordered_map>
#include <utility>

#include "rif/jsmath.h"

namespace rif {

// ---------------------------------------------------------------------------
// The arena

/** A bump allocator: blocks of 64 KiB and more, freed together or rewound for the next build. */
class Arena {
 public:
  Arena() = default;
  Arena(const Arena&) = delete;
  Arena& operator=(const Arena&) = delete;
  ~Arena() { release(); }

  void* alloc(size_t size, size_t align) {
    uintptr_t p = (uintptr_t(cur_) + align - 1) & ~uintptr_t(align - 1);
    if (p + size > uintptr_t(end_)) [[unlikely]] return grow(size, align);
    cur_ = reinterpret_cast<char*>(p + size);
    return reinterpret_cast<void*>(p);
  }

  /** Every block back to the system. */
  void release() {
    Block* b = head_;
    while (b) {
      Block* next = b->next;
      std::free(b);
      b = next;
    }
    head_ = nullptr;
    cur_ = end_ = nullptr;
    bytes_ = 0;
  }

  /**
   * Empties the arena for another build, keeping its memory as one block of the size this
   * build took, so the next one neither asks the system for it nor faults its pages in again.
   * More than `keep` bytes go back to the system.
   */
  void rewind(size_t keep) {
    if (!head_) return;
    if (bytes_ > keep) return release();
    if (head_->next) {
      const size_t size = bytes_;
      release();
      auto* b = static_cast<Block*>(std::malloc(size));
      if (!b) return;  // the next build starts from nothing
      b->next = nullptr;
      b->size = size;
      head_ = b;
      bytes_ = size;
      end_ = reinterpret_cast<char*>(b) + size;
    }
    cur_ = reinterpret_cast<char*>(head_ + 1);
  }

  /** Bytes taken from the system so far. */
  size_t bytes() const { return bytes_; }

  /** Whether `p` lies in one of this arena's blocks. */
  bool owns(const void* p) const {
    auto a = uintptr_t(p);
    for (const Block* b = head_; b; b = b->next)
      if (a >= uintptr_t(b) && a < uintptr_t(b) + b->size) return true;
    return false;
  }

 private:
  struct Block {
    Block* next;
    size_t size;
  };
  void* grow(size_t size, size_t align);

  Block* head_ = nullptr;
  char* cur_ = nullptr;
  char* end_ = nullptr;
  size_t bytes_ = 0;
};

inline void* Arena::grow(size_t size, size_t align) {
  size_t want = size + align + sizeof(Block);
  size_t blockSize = bytes_ < (1u << 16) ? (1u << 16) : bytes_;  // double as it grows
  if (blockSize > (64u << 20)) blockSize = 64u << 20;
  if (blockSize < want) blockSize = want;
  auto* b = static_cast<Block*>(std::malloc(blockSize));
  if (!b) throw std::bad_alloc();
  b->next = head_;
  b->size = blockSize;
  head_ = b;
  bytes_ += blockSize;
  cur_ = reinterpret_cast<char*>(b + 1);
  end_ = reinterpret_cast<char*>(b) + blockSize;
  uintptr_t p = (uintptr_t(cur_) + align - 1) & ~uintptr_t(align - 1);
  cur_ = reinterpret_cast<char*>(p + size);
  return reinterpret_cast<void*>(p);
}

/** The arena of the build running on this thread. */
inline thread_local Arena* tlArena = nullptr;

/** The arena module constants live in: made once, never freed. */
inline Arena& permanentArena() {
  static Arena* a = new Arena();
  return *a;
}

/** Makes `a` this thread's arena while it lives. */
class ArenaScope {
 public:
  explicit ArenaScope(Arena& a) : prev_(tlArena) { tlArena = &a; }
  ~ArenaScope() { tlArena = prev_; }
  ArenaScope(const ArenaScope&) = delete;
  ArenaScope& operator=(const ArenaScope&) = delete;

 private:
  Arena* prev_;
};

/** The most memory a thread keeps for its next build (BuildScope); a larger build's goes back to the system. */
inline constexpr size_t kKeepBuildBytes = 64u << 20;

/**
 * One build's arena, current on this thread while the scope lives: the thread's own, rewound
 * for the next build when the scope ends, or a fresh one inside another build's scope.
 */
class BuildScope {
 public:
  BuildScope() : outer_(busy()), scope_(outer_ ? nested_ : pooled()) { busy() = true; }
  ~BuildScope() {
    if (outer_) return;
    pooled().rewind(kKeepBuildBytes);
    busy() = false;
  }
  BuildScope(const BuildScope&) = delete;
  BuildScope& operator=(const BuildScope&) = delete;
  Arena& arena() { return outer_ ? nested_ : pooled(); }

 private:
  static Arena& pooled() {
    static thread_local Arena a;
    return a;
  }
  static bool& busy() {
    static thread_local bool b = false;
    return b;
  }
  bool outer_;
  Arena nested_;
  ArenaScope scope_;
};

/**
 * The arena of this thread's kept caches: number tables a build fills and the next one on the
 * thread reads (Table::makeKept), as JavaScript keeps them. Freed with the thread.
 */
inline Arena& keptArena() {
  static thread_local Arena a;
  return a;
}

/** Whether module initialization (not a build) is running on this thread. */
inline bool initializing() { return tlArena == &permanentArena(); }

/**
 * A container module initialization made, written during a build: a cache a closure made at
 * load time keeps (`const memo = new Map()` inside a function the module runs). JavaScript
 * keeps it across builds; here the build's objects would die with its arena under it, and
 * builds on other threads would write it at once. Keep such a cache in a module variable, which
 * the transpiler makes per thread and resets at every build.
 */
[[noreturn]] inline void frozenWrite() {
  throw std::logic_error("rif: a container made at module load written during a build (keep the cache in a module variable)");
}

/**
 * The objects a struct conversion made this build, by source and conversion. JavaScript
 * converts nothing: `{ front: hood, rear: hood }` holds one object twice, and `n === s.rear`
 * tells the ends apart by it. A conversion here copies, so it hands back the copy it made of
 * the same source before, and identity holds. Cleared at the start of every build.
 */
struct ConvKey {
  const void* src;
  const void* conv;
  bool operator==(const ConvKey& o) const { return src == o.src && conv == o.conv; }
};
struct ConvKeyHash {
  size_t operator()(const ConvKey& k) const { return std::hash<const void*>()(k.src) * 31u ^ std::hash<const void*>()(k.conv); }
};
inline thread_local std::unordered_map<ConvKey, void*, ConvKeyHash> tlConvMemo;
inline void clearConvMemo() { tlConvMemo.clear(); }

[[noreturn]] inline void noArena() { throw std::logic_error("rif: no arena (build outside a BuildScope)"); }

inline void* allocRaw(size_t size, size_t align) {
  Arena* a = tlArena;
  if (!a) [[unlikely]] noArena();
  return a->alloc(size, align);
}

template <class T, class... A>
inline T* make(A&&... a) {
  static_assert(std::is_trivially_destructible_v<T>, "arena types are never destroyed");
  return new (allocRaw(sizeof(T), alignof(T))) T(std::forward<A>(a)...);
}

// ---------------------------------------------------------------------------
// Errors

/** A JavaScript `throw new Error(message)`. */
struct Error : std::runtime_error {
  using std::runtime_error::runtime_error;
};

// ---------------------------------------------------------------------------
// Strings

/** An immutable string: a literal or arena characters. A null Str is undefined. */
struct Str {
  const char* p = nullptr;
  uint32_t n = 0;

  constexpr Str() = default;
  constexpr Str(std::nullptr_t) {}
  template <size_t N>
  constexpr Str(const char (&s)[N]) : p(s), n(uint32_t(N - 1)) {}
  constexpr Str(const char* s, uint32_t len) : p(s), n(len) {}

  constexpr bool isNull() const { return p == nullptr; }
  constexpr double length() const { return double(n); }
  std::string_view view() const { return std::string_view(p ? p : "", n); }
  std::string str() const { return std::string(view()); }
  char operator[](size_t i) const { return p[i]; }
};

inline bool operator==(Str a, Str b) {
  if (a.p == b.p) return a.n == b.n;
  if (!a.p || !b.p) return false;
  return a.n == b.n && std::memcmp(a.p, b.p, a.n) == 0;
}
inline bool operator!=(Str a, Str b) { return !(a == b); }
inline bool operator<(Str a, Str b) { return a.view() < b.view(); }
inline bool operator>(Str a, Str b) { return b.view() < a.view(); }
inline bool operator<=(Str a, Str b) { return !(b.view() < a.view()); }
inline bool operator>=(Str a, Str b) { return !(a.view() < b.view()); }

/** A copy of `s` in the arena. */
inline Str strOf(std::string_view s) {
  auto* d = static_cast<char*>(allocRaw(s.size() + 1, 1));
  std::memcpy(d, s.data(), s.size());
  d[s.size()] = 0;
  return Str(d, uint32_t(s.size()));
}

/** Number to string as JavaScript prints it (Number.prototype.toString()). */
std::string numberToString(double v);

inline Str toStr(Str s) { return s; }
inline Str toStr(double v) { return strOf(numberToString(v)); }
inline Str toStr(bool b) { return b ? Str("true") : Str("false"); }

/** A template literal or `+` of strings. */
template <class... A>
inline Str cat(A... parts) {
  std::string s;
  ((s += toStr(parts).isNull() ? std::string_view("undefined") : toStr(parts).view()), ...);
  return strOf(s);
}

inline Str slice(Str s, double from, double to) {
  auto clampIndex = [&](double i) {
    double n = s.n;
    if (std::isnan(i)) return 0.0;
    i = std::trunc(i);
    if (i < 0) i = std::max(0.0, n + i);
    return std::min(i, n);
  };
  double a = clampIndex(from), b = clampIndex(to);
  if (b <= a) return Str("");
  return Str(s.p + size_t(a), uint32_t(b - a));
}
inline Str slice(Str s, double from) { return slice(s, from, s.n); }

/** parseInt(s, radix) for radix 2..36 (no prefix handling beyond what JS does for 16). */
double parseInt(Str s, double radix = 10);
/** Number(s): the StringToNumber conversion. */
double toNumber(Str s);
inline double toNumber(double v) { return v; }
inline double toNumber(bool b) { return b ? 1.0 : 0.0; }

// ---------------------------------------------------------------------------
// Optional values: a number or a boolean that may be undefined

template <class T>
struct Opt {
  T v{};
  bool has = false;
  constexpr Opt() = default;
  constexpr Opt(std::nullptr_t) {}
  constexpr Opt(T x) : v(x), has(true) {}
  template <class U, class = std::enable_if_t<std::is_arithmetic_v<U> && !std::is_same_v<U, T>>>
  constexpr Opt(U x) : v(T(x)), has(true) {}
};

/** What `x!` or a narrowed read of an optional value gives. */
template <class T>
inline T val(Opt<T> o) { return o.v; }
template <class T>
inline T val(T x) { return x; }

/** `a ?? b` */
template <class T>
inline T orElse(Opt<T> a, T b) { return a.has ? a.v : b; }
template <class T>
inline T* orElse(T* a, T* b) { return a ? a : b; }
inline Str orElse(Str a, Str b) { return a.isNull() ? b : a; }

/** A value read where JavaScript could see undefined: the number NaN. */
inline double numOr(Opt<double> o) { return o.has ? o.v : std::numeric_limits<double>::quiet_NaN(); }

/** The nullable form of a type: pointers, strings and functions are their own. */
template <class T>
struct Nullable {
  using type = T;
};
template <>
struct Nullable<double> {
  using type = Opt<double>;
};
template <>
struct Nullable<bool> {
  using type = Opt<bool>;
};

template <class T>
inline bool isNullish(T* p) { return p == nullptr; }
inline bool isNullish(Str s) { return s.isNull(); }
template <class T>
inline bool isNullish(Opt<T> o) { return !o.has; }
inline bool isNullish(double) { return false; }
inline bool isNullish(bool) { return false; }

// ---------------------------------------------------------------------------
// Truthiness

inline bool truthy(double v) { return v != 0 && !std::isnan(v); }
inline bool truthy(bool b) { return b; }
inline bool truthy(Str s) { return s.n > 0; }
template <class T>
inline bool truthy(T* p) { return p != nullptr; }
template <class T>
inline bool truthy(Opt<T> o) { return o.has && truthy(o.v); }

// ---------------------------------------------------------------------------
// Functions: an arena closure and its trampoline, two words, copied by value

template <class S>
struct Fn;

/** Whether a parameter of type A passes for one of type B: the same, or a base class pointer cast down. */
template <class A, class B>
inline constexpr bool castsTo =
    std::is_same_v<A, B> || (std::is_pointer_v<A> && std::is_pointer_v<B> &&
                             std::is_base_of_v<std::remove_pointer_t<A>, std::remove_pointer_t<B>>);

template <class R, class... A>
struct Fn<R(A...)> {
  void* env = nullptr;
  R (*call)(void*, A...) = nullptr;

  constexpr Fn() = default;
  constexpr Fn(std::nullptr_t) {}
  template <class L, class = std::enable_if_t<!std::is_same_v<std::decay_t<L>, Fn> && std::is_invocable_v<L&, A...>>>
  Fn(L l) {
    using D = std::decay_t<L>;
    if constexpr (std::is_empty_v<D> && std::is_default_constructible_v<D>) {
      env = nullptr;
    } else {
      env = make<D>(std::move(l));
    }
    call = [](void* e, A... a) -> R {
      if constexpr (std::is_empty_v<D> && std::is_default_constructible_v<D>) {
        (void)e;
        D d{};
        return run(d, std::forward<A>(a)...);
      } else {
        return run(*static_cast<D*>(e), std::forward<A>(a)...);
      }
    };
  }
  /**
   * A function of other parameter types whose arguments these cast to: a generic
   * callback of `MeshBuilder*` where `(m: this) => void` gives a `MeshCore*` (every
   * MeshCore is built as a MeshBuilder).
   */
  template <class R2, class... B>
    requires(sizeof...(B) == sizeof...(A) && !std::is_invocable_v<Fn<R2(B...)>&, A...> && (castsTo<A, B> && ...))
  Fn(Fn<R2(B...)> f)
      : Fn([f](A... a) -> R {
          if constexpr (std::is_void_v<R>) f(static_cast<B>(a)...);
          else return static_cast<R>(f(static_cast<B>(a)...));
        }) {}

  R operator()(A... a) const { return call(env, std::forward<A>(a)...); }

 private:
  template <class D>
  static R run(D& d, A... a) {
    // a callback that returns nothing as a function of a value type (rif::Unit): that type's default
    if constexpr (std::is_void_v<std::invoke_result_t<D&, A...>> && !std::is_void_v<R>) {
      d(std::forward<A>(a)...);
      return R{};
    } else {
      return static_cast<R>(d(std::forward<A>(a)...));
    }
  }

 public:
  explicit operator bool() const { return call != nullptr; }
  bool operator==(const Fn& o) const { return env == o.env && call == o.call; }
};

template <class S>
inline bool isNullish(Fn<S> f) { return !f; }
template <class S>
inline bool truthy(Fn<S> f) { return bool(f); }

/** A mutable local captured by a closure: it lives in the arena, so every closure sees one variable. */
template <class T, class... A>
inline T* box(A&&... a) { return make<T>(std::forward<A>(a)...); }

/** Runs `f` when the scope ends, normally or by a throw: a `finally` block. */
template <class F>
struct Finally {
  F f;
  ~Finally() { f(); }
};
template <class F>
Finally(F) -> Finally<F>;

// ---------------------------------------------------------------------------
// Arrays

inline uint32_t ix(double i) { return uint32_t(int64_t(i)); }

template <class T>
inline T undefinedOf() {
  if constexpr (std::is_same_v<T, double>) return std::numeric_limits<double>::quiet_NaN();
  else return T{};
}

/** A JavaScript array: growable, in the arena, read past the end as undefined. */
template <class T>
struct Arr {
  T* d = nullptr;
  uint32_t n = 0;
  uint32_t cap = 0;

  /** An empty array with room for `reserve` elements, the room in the same allocation. */
  static Arr* make(uint32_t reserve = 0) {
    static_assert(std::is_trivially_copyable_v<T> && std::is_trivially_destructible_v<T>);
    constexpr size_t head = (sizeof(Arr) + alignof(T) - 1) / alignof(T) * alignof(T);
    constexpr size_t align = alignof(Arr) > alignof(T) ? alignof(Arr) : alignof(T);
    char* m = static_cast<char*>(allocRaw(head + sizeof(T) * reserve, align));
    auto* a = new (m) Arr();
    if (reserve) {
      a->d = reinterpret_cast<T*>(m + head);
      a->cap = reserve;
    }
    return a;
  }
  static Arr* of(std::initializer_list<T> l) {
    auto* a = make(uint32_t(l.size()));
    std::memcpy(static_cast<void*>(a->d), l.begin(), sizeof(T) * l.size());
    a->n = uint32_t(l.size());
    return a;
  }
  /** `new Array(n).fill(v)` */
  static Arr* filled(uint32_t count, T v) {
    auto* a = make(count);
    for (uint32_t i = 0; i < count; i++) a->d[i] = v;
    a->n = count;
    return a;
  }

  void reserve(uint32_t want) {
    if (want <= cap) return;
    if (!initializing() && permanentArena().owns(this)) [[unlikely]] frozenWrite();
    uint32_t c = cap ? cap : 4;
    while (c < want) c *= 2;
    T* nd = static_cast<T*>(allocRaw(sizeof(T) * c, alignof(T)));
    if (n) std::memcpy(static_cast<void*>(nd), d, sizeof(T) * n);
    d = nd;
    cap = c;
  }
  double length() const { return double(n); }
  void setLength(double len) {
    uint32_t l = ix(len);
    if (l < n && !initializing() && permanentArena().owns(this)) [[unlikely]] frozenWrite();
    if (l > n) {
      reserve(l);
      for (uint32_t i = n; i < l; i++) d[i] = undefinedOf<T>();
    }
    n = l;
  }
  T& operator[](uint32_t i) { return d[i]; }
  const T& operator[](uint32_t i) const { return d[i]; }
  void push1(T v) {
    if (n == cap) reserve(n + 1);
    d[n++] = v;
  }
  T* begin() { return d; }
  T* end() { return d + n; }
};

/** `a.length = n` */
template <class T>
inline double setLen(Arr<T>* a, double len) {
  a->setLength(len);
  return len;
}

template <class T>
struct IsArr : std::false_type {};
template <class T>
struct IsArr<Arr<T>*> : std::true_type {};

/** `a[i]` as a read: undefined past the end. */
template <class T>
inline T at(const Arr<T>* a, double i) {
  if (i >= 0 && i < double(a->n)) return a->d[uint32_t(i)];
  return undefinedOf<T>();
}
/** `a[i]` for an element JavaScript code may see as undefined (an optional number). */
template <class T>
inline typename Nullable<T>::type atOpt(const Arr<T>* a, double i) {
  if (i >= 0 && i < double(a->n)) return a->d[uint32_t(i)];
  return typename Nullable<T>::type{};
}
/** `a[i] = v`: grows the array, filling any gap with undefined. */
template <class T, class V>
inline T& setAt(Arr<T>* a, double i, V v) {
  uint32_t k = ix(i);
  if (k >= a->n) a->setLength(double(k) + 1);
  a->d[k] = T(v);
  return a->d[k];
}
/** `a[i]` as an lvalue the code then updates (`a[i] += x`). */
template <class T>
inline T& ref(Arr<T>* a, double i) {
  uint32_t k = ix(i);
  if (k >= a->n) a->setLength(double(k) + 1);
  return a->d[k];
}

template <class T, class... V>
inline double push(Arr<T>* a, V... v) {
  a->reserve(a->n + uint32_t(sizeof...(V)));
  ((a->d[a->n++] = T(v)), ...);
  return double(a->n);
}
/** `a.push(...b)`: `b` read whole before `a` grows (it may be `a`). */
template <class T>
inline void pushAll(Arr<T>* a, const Arr<T>* b) {
  uint32_t m = b->n;
  a->reserve(a->n + m);
  if (a == b) {
    for (uint32_t i = 0; i < m; i++) a->d[a->n + i] = a->d[i];
  } else {
    std::memcpy(static_cast<void*>(a->d + a->n), b->d, sizeof(T) * m);
  }
  a->n += m;
}

template <class T>
inline T pop(Arr<T>* a) { return a->n ? a->d[--a->n] : undefinedOf<T>(); }
template <class T>
inline T shift(Arr<T>* a) {
  if (!a->n) return undefinedOf<T>();
  T v = a->d[0];
  std::memmove(static_cast<void*>(a->d), a->d + 1, sizeof(T) * (a->n - 1));
  a->n--;
  return v;
}

template <class T>
inline double relIndex(const Arr<T>* a, double i, double dflt) {
  if (std::isnan(i)) return dflt;
  i = std::trunc(i);
  double n = a->n;
  if (i < 0) return std::max(0.0, n + i);
  return std::min(i, n);
}

template <class T>
inline Arr<T>* slice(const Arr<T>* a, double from = 0, double to = std::numeric_limits<double>::infinity()) {
  double s = relIndex(a, from, 0), e = relIndex(a, to, a->n);
  uint32_t count = e > s ? uint32_t(e - s) : 0;
  auto* r = Arr<T>::make(count);
  if (count) std::memcpy(static_cast<void*>(r->d), a->d + uint32_t(s), sizeof(T) * count);
  r->n = count;
  return r;
}

/** `a.splice(start, deleteCount)`: removes and returns the elements. */
template <class T>
inline Arr<T>* splice(Arr<T>* a, double start, double count) {
  uint32_t s = uint32_t(relIndex(a, start, 0));
  double c = std::isnan(count) ? 0 : std::trunc(count);
  uint32_t k = uint32_t(std::max(0.0, std::min(c, double(a->n - s))));
  auto* r = Arr<T>::make(k);
  if (k) std::memcpy(static_cast<void*>(r->d), a->d + s, sizeof(T) * k);
  r->n = k;
  std::memmove(static_cast<void*>(a->d + s), a->d + s + k, sizeof(T) * (a->n - s - k));
  a->n -= k;
  return r;
}

/** `a.splice(start, count, ...items)`: the removed elements; `items` go in their place. */
template <class T>
inline Arr<T>* spliceIns(Arr<T>* a, double start, double count, Arr<T>* items) {
  uint32_t s = uint32_t(relIndex(a, start, 0));
  auto* r = splice(a, start, count);
  uint32_t n0 = a->n, m = items->n;
  for (uint32_t i = 0; i < m; i++) a->push1(items->d[i]);  // room for the items
  std::memmove(static_cast<void*>(a->d + s + m), a->d + s, sizeof(T) * (n0 - s));
  if (m) std::memcpy(static_cast<void*>(a->d + s), items->d, sizeof(T) * m);
  return r;
}

/**
 * Calls `f(x, i, self)`, `f(x, i)` or `f(x)`, whichever it takes (a JavaScript
 * callback ignores what it does not name; `self` is the array iterated, if any).
 */
template <class F, class T, class O = std::nullptr_t>
inline decltype(auto) callback(F& f, T& x, uint32_t i, O self = nullptr) {
  if constexpr (!std::is_same_v<O, std::nullptr_t> && std::is_invocable_v<F&, T&, double, O>) return f(x, double(i), self);
  else if constexpr (std::is_invocable_v<F&, T&, double>) return f(x, double(i));
  else if constexpr (std::is_invocable_v<F&, T&>) return f(x);
  else return f();
}
template <class F, class A, class T, class O = std::nullptr_t>
inline decltype(auto) callback2(F& f, A& acc, T& x, uint32_t i, O self = nullptr) {
  if constexpr (!std::is_same_v<O, std::nullptr_t> && std::is_invocable_v<F&, A&, T&, double, O>) return f(acc, x, double(i), self);
  else if constexpr (std::is_invocable_v<F&, A&, T&, double>) return f(acc, x, double(i));
  else if constexpr (std::is_invocable_v<F&, A&, T&>) return f(acc, x);
  else if constexpr (std::is_invocable_v<F&, A&>) return f(acc);
  else return f();
}

/** A temporary as an lvalue, for `callback` (which takes its element by reference). */
template <class T>
inline T& lv(T&& x) { return x; }

/** Calls `f(a, b)` or `f(a)`, whichever it takes. */
template <class F, class A, class B>
inline decltype(auto) callOpt(F& f, const A& a, const B& b) {
  if constexpr (std::is_invocable_v<F&, const A&, const B&>) return f(a, b);
  else return f(a);
}

template <class T, class F>
inline auto map(Arr<T>* a, F f) {
  using R = std::decay_t<decltype(callback(f, a->d[0], 0, a))>;
  uint32_t n = a->n;
  auto* r = Arr<R>::make(n);
  for (uint32_t i = 0; i < n && i < a->n; i++) r->d[r->n++] = callback(f, a->d[i], i, a);
  return r;
}
template <class R, class T, class F>
inline Arr<R>* mapTo(Arr<T>* a, F f) {
  uint32_t n = a->n;
  auto* r = Arr<R>::make(n);
  for (uint32_t i = 0; i < n && i < a->n; i++) r->d[r->n++] = R(callback(f, a->d[i], i, a));
  return r;
}
/** An array converted element by element to another storage type: null stays null,
 * as the JavaScript value it stands for is the same array. */
template <class R, class T, class F>
inline Arr<R>* convArr(Arr<T>* a, F f) {
  return a ? mapTo<R>(a, f) : nullptr;
}
template <class T, class F>
inline void forEach(Arr<T>* a, F f) {
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n && i < a->n; i++) callback(f, a->d[i], i, a);
}
template <class T, class F>
inline Arr<T>* filter(Arr<T>* a, F f) {
  auto* r = Arr<T>::make();
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n && i < a->n; i++) {
    T x = a->d[i];
    if (truthy(callback(f, x, i, a))) r->push1(x);
  }
  return r;
}
template <class T, class F>
inline bool some(Arr<T>* a, F f) {
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n && i < a->n; i++)
    if (truthy(callback(f, a->d[i], i, a))) return true;
  return false;
}
template <class T, class F>
inline bool every(Arr<T>* a, F f) {
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n && i < a->n; i++)
    if (!truthy(callback(f, a->d[i], i, a))) return false;
  return true;
}
template <class T, class F>
inline double findIndex(Arr<T>* a, F f) {
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n; i++) {
    T x = i < a->n ? a->d[i] : undefinedOf<T>();
    if (truthy(callback(f, x, i, a))) return double(i);
  }
  return -1;
}
template <class T, class F>
inline typename Nullable<T>::type find(Arr<T>* a, F f) {
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n; i++) {
    T x = i < a->n ? a->d[i] : undefinedOf<T>();
    if (truthy(callback(f, x, i, a))) return x;
  }
  return typename Nullable<T>::type{};
}
template <class T, class F, class A>
inline A reduce(Arr<T>* a, F f, A init) {
  A acc = init;
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n && i < a->n; i++) acc = A(callback2(f, acc, a->d[i], i, a));
  return acc;
}
template <class T, class F>
inline T reduce1(Arr<T>* a, F f) {
  if (!a->n) throw Error("Reduce of empty array with no initial value");
  T acc = a->d[0];
  uint32_t n = a->n;
  for (uint32_t i = 1; i < n && i < a->n; i++) acc = T(callback2(f, acc, a->d[i], i, a));
  return acc;
}
template <class T, class F>
inline auto flatMap(Arr<T>* a, F f) {
  using RA = std::decay_t<decltype(callback(f, a->d[0], 0, a))>;
  using R = std::remove_pointer_t<RA>;
  using E = std::decay_t<decltype(std::declval<R>().d[0])>;
  auto* r = Arr<E>::make();
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n && i < a->n; i++) {
    if constexpr (std::is_pointer_v<RA>) {
      pushAll(r, static_cast<const Arr<E>*>(callback(f, a->d[i], i, a)));
    } else {
      // a callback that returns a tuple (`cut.flatMap(hole)` of [number, number]): its elements
      RA t = callback(f, a->d[i], i, a);
      for (const auto& x : t.d) r->push1(x);
    }
  }
  return r;
}

inline bool sameValueZero(double a, double b) { return a == b || (std::isnan(a) && std::isnan(b)); }
template <class T>
inline bool sameValueZero(const T& a, const T& b) { return a == b; }

template <class T, class V>
inline bool includes(const Arr<T>* a, V v) {
  for (uint32_t i = 0; i < a->n; i++)
    if (sameValueZero(a->d[i], T(v))) return true;
  return false;
}
template <class T, class V>
inline double indexOf(const Arr<T>* a, V v) {
  for (uint32_t i = 0; i < a->n; i++)
    if (a->d[i] == T(v)) return double(i);
  return -1;
}

/** `a.sort(cmp)`: stable, as V8's TimSort; `cmp` returns a number. */
template <class T, class F>
inline Arr<T>* sort(Arr<T>* a, F cmp) {
  // insertion sort for short arrays, merge sort beyond: both stable
  uint32_t n = a->n;
  if (n < 2) return a;
  if (n <= 16) {
    for (uint32_t i = 1; i < n; i++) {
      T x = a->d[i];
      uint32_t j = i;
      while (j > 0 && cmp(a->d[j - 1], x) > 0) {
        a->d[j] = a->d[j - 1];
        j--;
      }
      a->d[j] = x;
    }
    return a;
  }
  T* tmp = static_cast<T*>(allocRaw(sizeof(T) * n, alignof(T)));
  T* src = a->d;
  T* dst = tmp;
  for (uint32_t width = 1; width < n; width *= 2) {
    for (uint32_t lo = 0; lo < n; lo += 2 * width) {
      uint32_t mid = std::min(lo + width, n), hi = std::min(lo + 2 * width, n);
      uint32_t i = lo, j = mid, k = lo;
      while (i < mid && j < hi) dst[k++] = cmp(src[j], src[i]) < 0 ? src[j++] : src[i++];
      while (i < mid) dst[k++] = src[i++];
      while (j < hi) dst[k++] = src[j++];
    }
    std::swap(src, dst);
  }
  if (src != a->d) std::memcpy(static_cast<void*>(a->d), src, sizeof(T) * n);
  return a;
}
/** `a.sort()` with no comparator: by the elements' strings, as JavaScript does. */
template <class T>
inline Arr<T>* sortDefault(Arr<T>* a) {
  if constexpr (std::is_same_v<T, Str>) {
    return sort(a, [](Str x, Str y) { return x < y ? -1.0 : (y < x ? 1.0 : 0.0); });
  } else {
    return sort(a, [](T x, T y) {
      Str sx = toStr(x), sy = toStr(y);
      return sx < sy ? -1.0 : (sy < sx ? 1.0 : 0.0);
    });
  }
}

template <class T>
inline Arr<T>* reverse(Arr<T>* a) {
  for (uint32_t i = 0, j = a->n ? a->n - 1 : 0; i < j; i++, j--) std::swap(a->d[i], a->d[j]);
  return a;
}

template <class T>
inline Arr<T>* concat(const Arr<T>* a, const Arr<T>* b) {
  auto* r = slice(a);
  pushAll(r, b);
  return r;
}

template <class T>
inline Str join(const Arr<T>* a, Str sep = Str(",")) {
  std::string s;
  for (uint32_t i = 0; i < a->n; i++) {
    if (i) s += sep.view();
    if constexpr (std::is_same_v<T, Str>) s += a->d[i].view();
    else s += toStr(a->d[i]).view();
  }
  return strOf(s);
}

/** `Array.from({ length }, (_, i) => f(i))` */
template <class F>
inline auto arrayFrom(double length, F f) {
  using R = std::decay_t<decltype(f(0.0))>;
  uint32_t n = std::isnan(length) || length < 0 ? 0 : uint32_t(length);
  auto* r = Arr<R>::make(n);
  for (uint32_t i = 0; i < n; i++) r->d[r->n++] = f(double(i));
  return r;
}

/** Fills `a` with `v`: `new Array(n).fill(v)` and `a.fill(v)`. */
template <class T, class V>
inline Arr<T>* fill(Arr<T>* a, V v) {
  for (uint32_t i = 0; i < a->n; i++) a->d[i] = T(v);
  return a;
}

// ---------------------------------------------------------------------------
// Records, maps and sets: insertion-ordered, small linear tables with a hashed
// index once they grow

inline uint64_t hashOf(Str s) {
  uint64_t h = 1469598103934665603ull;
  for (uint32_t i = 0; i < s.n; i++) h = (h ^ uint8_t(s.p[i])) * 1099511628211ull;
  return h;
}
inline uint64_t hashOf(double v) {
  if (v == 0) v = 0;  // -0 is +0 as a key
  uint64_t u;
  std::memcpy(&u, &v, 8);
  u ^= u >> 33;
  u *= 0xff51afd7ed558ccdull;
  u ^= u >> 33;
  return u;
}
template <class T>
inline uint64_t hashOf(T* p) { return hashOf(double(uintptr_t(p))); }
inline bool keyEq(Str a, Str b) { return a == b; }
inline bool keyEq(double a, double b) { return sameValueZero(a, b); }
template <class T>
inline bool keyEq(T* a, T* b) { return a == b; }

/** A JavaScript Map (and, with values unused, a Set): insertion order, deletion leaves a tombstone. */
template <class K, class V>
struct Table {
  struct Entry {
    K key;
    V value;
    bool live;
  };
  Entry* e = nullptr;
  uint32_t n = 0;     // entries used, live or not
  uint32_t cap = 0;
  uint32_t live = 0;
  bool perm = false;  // made by module initialization: frozen while a build runs
  bool kept = false;  // a cache of plain numbers kept between this thread's builds: it grows in keptArena()
  int32_t* index = nullptr;  // open addressing over entry indices, when large
  uint32_t indexCap = 0;

  static Table* make() {
    auto* t = rif::make<Table>();
    t->perm = initializing();
    return t;
  }
  /** A cache kept from build to build on this thread; one module initialization makes is frozen like any other. */
  static Table* makeKept() {
    if (initializing()) return make();
    ArenaScope scope(keptArena());
    auto* t = rif::make<Table>();
    t->kept = true;
    return t;
  }
  void* room(size_t size, size_t align) { return kept ? keptArena().alloc(size, align) : allocRaw(size, align); }

  int32_t findSlot(const K& k) const {
    if (!index) {
      for (uint32_t i = 0; i < n; i++)
        if (e[i].live && keyEq(e[i].key, k)) return int32_t(i);
      return -1;
    }
    uint32_t mask = indexCap - 1;
    for (uint32_t h = uint32_t(hashOf(k)) & mask;; h = (h + 1) & mask) {
      int32_t i = index[h];
      if (i < 0) return -1;
      if (e[i].live && keyEq(e[i].key, k)) return i;
    }
  }
  void rebuildIndex() {
    indexCap = 16;
    while (indexCap < n * 2 + 2) indexCap *= 2;
    index = static_cast<int32_t*>(room(sizeof(int32_t) * indexCap, alignof(int32_t)));
    for (uint32_t i = 0; i < indexCap; i++) index[i] = -1;
    uint32_t mask = indexCap - 1;
    for (uint32_t i = 0; i < n; i++) {
      uint32_t h = uint32_t(hashOf(e[i].key)) & mask;
      while (index[h] >= 0) h = (h + 1) & mask;
      index[h] = int32_t(i);
    }
  }
  V* get(const K& k) {
    int32_t i = findSlot(k);
    return i < 0 ? nullptr : &e[i].value;
  }
  bool has(const K& k) const { return findSlot(k) >= 0; }
  V& set(const K& k, const V& v) {
    if (perm && !initializing()) [[unlikely]] frozenWrite();
    if constexpr (requires { v->kept; }) {
      if (kept && v && !v->kept) [[unlikely]] throw std::logic_error("rif: a build's own table stored in a cache kept between builds");
    }
    int32_t i = findSlot(k);
    if (i >= 0) {
      e[i].value = v;
      return e[i].value;
    }
    if (n == cap) {
      uint32_t c = cap ? cap * 2 : 8;
      auto* ne = static_cast<Entry*>(room(sizeof(Entry) * c, alignof(Entry)));
      if (n) std::memcpy(static_cast<void*>(ne), e, sizeof(Entry) * n);
      e = ne;
      cap = c;
    }
    // a Map or Set stores a -0 key as +0 (SameValueZero), so `[...new Set(zs)]` holds +0
    if constexpr (std::is_same_v<K, double>) e[n] = Entry{k == 0 ? 0.0 : k, v, true};
    else e[n] = Entry{k, v, true};
    n++;
    live++;
    if (n > 8 && (!index || n * 2 + 2 > indexCap)) rebuildIndex();
    else if (index) {
      uint32_t mask = indexCap - 1;
      uint32_t h = uint32_t(hashOf(k)) & mask;
      while (index[h] >= 0) h = (h + 1) & mask;
      index[h] = int32_t(n - 1);
    }
    return e[n - 1].value;
  }
  bool remove(const K& k) {
    if (perm && !initializing()) [[unlikely]] frozenWrite();
    int32_t i = findSlot(k);
    if (i < 0) return false;
    e[i].live = false;
    live--;
    return true;
  }
  double size() const { return double(live); }

  template <class F>
  void each(F f) {
    for (uint32_t i = 0; i < n; i++)
      if (e[i].live) f(e[i].key, e[i].value);
  }
};

/** A kept cache at the start of a build: this thread's from its last build, or a new one. */
template <class K, class V>
inline Table<K, V>* keptOr(Table<K, V>* t) {
  return t && t->kept ? t : Table<K, V>::makeKept();
}

struct Unit {};

/** TypeScript's `object`: a reference compared by identity (a Map or Set key). */
using Obj = const void*;

// ---------------------------------------------------------------------------
// Tuples

/**
 * A fixed-length tuple (`[number, number, number]`) as a value: no allocation, copied
 * where JavaScript would share a reference. The transpiler only writes elements of a
 * tuple where nothing else can see it (docs/guide/cpp-transpiler.md, "Tuples"), so the
 * copy is never observed. Deliberately without ==: JavaScript compares identity.
 */
template <class T, uint32_t N>
struct Tup {
  T d[N];
  T& operator[](uint32_t i) { return d[i]; }
  const T& operator[](uint32_t i) const { return d[i]; }
  static constexpr double length() { return double(N); }
  /** `a === b` of a tuple the code compares with one of its own (`bands.indexOf(band)`, `plinth === STONE`): element-wise. */
  friend bool operator==(const Tup& a, const Tup& b) {
    for (uint32_t i = 0; i < N; i++)
      if (!(a.d[i] == b.d[i])) return false;
    return true;
  }
};

template <class T, uint32_t N>
struct Nullable<Tup<T, N>> {
  using type = Opt<Tup<T, N>>;
};

template <class T, uint32_t N>
inline bool truthy(const Tup<T, N>&) { return true; }
template <class T, uint32_t N>
inline bool isNullish(const Tup<T, N>&) { return false; }

/** `t[i]` with a computed index: undefined past the end, as for an array. */
template <class T, uint32_t N>
inline T at(const Tup<T, N>& t, double i) {
  const uint32_t k = ix(i);
  return i >= 0 && k < N ? t.d[k] : undefinedOf<T>();
}
[[noreturn]] inline void tupleRange() { throw Error("tuple element written past its end"); }
template <class T, uint32_t N>
inline T& ref(Tup<T, N>& t, double i) {
  const uint32_t k = ix(i);
  if (!(i >= 0 && k < N)) [[unlikely]] tupleRange();
  return t.d[k];
}
template <class T, uint32_t N, class V>
inline T& setAt(Tup<T, N>& t, double i, V v) { return ref(t, i) = T(v); }

/** A tuple where an array is wanted (`p.map(...)`, a `number[]` parameter): a new array. */
template <class T, uint32_t N>
inline Arr<T>* toArr(const Tup<T, N>& t) {
  auto* a = Arr<T>::make(N);
  for (uint32_t i = 0; i < N; i++) a->d[i] = t.d[i];
  a->n = N;
  return a;
}
/** An array where a tuple is wanted (`a.map(...) as Vec3`): its first N elements. */
template <uint32_t N, class T>
inline Tup<T, N> toTup(const Arr<T>* a) {
  Tup<T, N> t;
  for (uint32_t i = 0; i < N; i++) t.d[i] = i < a->n ? a->d[i] : undefinedOf<T>();
  return t;
}
/** `t.map(f)` of a tuple: TypeScript calls the result an array; it stays a tuple until one is needed. */
template <class R, class T, uint32_t N, class F>
inline Tup<R, N> mapTup(const Tup<T, N>& t, F f) {
  Tup<R, N> r;
  for (uint32_t i = 0; i < N; i++) {
    T x = t.d[i];
    r.d[i] = R(callback(f, x, i));
  }
  return r;
}
template <class T, uint32_t N>
inline void pushAll(Arr<T>* a, const Tup<T, N>& t) {
  a->reserve(a->n + N);
  for (uint32_t i = 0; i < N; i++) a->d[a->n++] = t.d[i];
}

/**
 * A tuple of mixed element types (`[number, number, string]`) as a value, like Tup:
 * element i is `hget<i>(t)`. Trivially copyable, so it lives in arrays as Tup does.
 */
template <size_t I, class T>
struct HLeaf {
  T v{};
};
template <class S, class... T>
struct HBase;
template <size_t... I, class... T>
struct HBase<std::index_sequence<I...>, T...> : HLeaf<I, T>... {};
template <class... T>
struct HTup : HBase<std::index_sequence_for<T...>, T...> {
  static constexpr double length() { return double(sizeof...(T)); }
  friend bool operator==(const HTup& a, const HTup& b) { return eq(a, b, std::index_sequence_for<T...>{}); }
  template <class... A>
  static HTup of(A... x) {
    HTup r{};
    fill(r, std::index_sequence_for<T...>{}, x...);
    return r;
  }

 private:
  template <size_t... I>
  static bool eq(const HTup& a, const HTup& b, std::index_sequence<I...>) {
    return ((static_cast<const HLeaf<I, T>&>(a).v == static_cast<const HLeaf<I, T>&>(b).v) && ...);
  }
  template <size_t... I, class... A>
  static void fill(HTup& r, std::index_sequence<I...>, A... x) {
    ((static_cast<HLeaf<I, T>&>(r).v = T(x)), ...);
  }
};
template <size_t I, class T>
inline T& hget(HLeaf<I, T>& l) { return l.v; }
template <size_t I, class T>
inline const T& hget(const HLeaf<I, T>& l) { return l.v; }

template <class... T>
struct Nullable<HTup<T...>> {
  using type = Opt<HTup<T...>>;
};
template <class... T>
inline bool truthy(const HTup<T...>&) { return true; }
template <class... T>
inline bool isNullish(const HTup<T...>&) { return false; }

/** `Record<string, V>` and `Map<K, V>`. */
template <class K, class V>
using Map = Table<K, V>;
template <class V>
using Rec = Table<Str, V>;
/** `Set<T>` */
template <class T>
using Set = Table<T, Unit>;

/** `rec[k]` as a read: undefined when absent. */
template <class K, class V>
inline typename Nullable<V>::type get(Table<K, V>* t, const std::type_identity_t<K>& k) {
  V* v = t->get(k);
  if (!v) return typename Nullable<V>::type{};
  return *v;
}
/** `rec[k]` where the type promises the key (a record over a closed key set). */
template <class K, class V>
inline V getOr(Table<K, V>* t, const std::type_identity_t<K>& k) {
  V* v = t->get(k);
  return v ? *v : undefinedOf<V>();
}

template <class K, class V>
inline Arr<K>* keys(Table<K, V>* t) {
  auto* r = Arr<K>::make(t->live);
  t->each([&](const K& k, V&) { r->push1(k); });
  return r;
}
template <class K, class V>
inline Arr<V>* values(Table<K, V>* t) {
  auto* r = Arr<V>::make(t->live);
  t->each([&](const K&, V& v) { r->push1(v); });
  return r;
}
/** `Object.entries(rec)`: [key, value] pairs in insertion order. */
template <class V>
inline Arr<HTup<Str, V>>* entries(Rec<V>* t) {
  auto* r = Arr<HTup<Str, V>>::make(t->live);
  t->each([&](const Str& k, V& v) { r->push1(HTup<Str, V>::of(k, v)); });
  return r;
}
template <class T>
inline Set<T>* setOf(const Arr<T>* a) {
  auto* s = Set<T>::make();
  for (uint32_t i = 0; i < a->n; i++)
    if (!s->has(a->d[i])) s->set(a->d[i], Unit{});
  return s;
}
template <class T>
inline Arr<T>* setValues(Set<T>* s) { return keys(s); }

// ---------------------------------------------------------------------------
// Numbers as JavaScript computes them

inline double toInteger(double v) { return std::isfinite(v) ? std::trunc(v) : (std::isnan(v) ? 0 : v); }

/** ToInt32 */
inline int32_t toInt32(double v) {
  if (!std::isfinite(v)) return 0;
  double t = std::trunc(v);
  if (t >= -2147483648.0 && t <= 2147483647.0) return int32_t(t);
  double m = std::fmod(t, 4294967296.0);
  if (m < 0) m += 4294967296.0;
  return int32_t(uint32_t(uint64_t(m)));
}
/** ToUint32 */
inline uint32_t toUint32(double v) { return uint32_t(toInt32(v)); }

inline double bitOr(double a, double b) { return double(toInt32(a) | toInt32(b)); }
inline double bitAnd(double a, double b) { return double(toInt32(a) & toInt32(b)); }
inline double bitXor(double a, double b) { return double(toInt32(a) ^ toInt32(b)); }
inline double bitNot(double a) { return double(~toInt32(a)); }
inline double shl(double a, double b) { return double(int32_t(toUint32(a) << (toUint32(b) & 31))); }
inline double sar(double a, double b) { return double(toInt32(a) >> (toUint32(b) & 31)); }
inline double shr(double a, double b) { return double(toUint32(a) >> (toUint32(b) & 31)); }
inline double imul(double a, double b) { return double(int32_t(uint32_t(toInt32(a)) * uint32_t(toInt32(b)))); }

/** `a % b` */
inline double mod(double a, double b) {
  // integers (a loop counter % 3) exactly and fast; JavaScript's % keeps the dividend's sign, -0 too
  if (std::fabs(a) < 9.0e15 && std::fabs(b) < 9.0e15 && b != 0) {
    const auto ia = int64_t(a), ib = int64_t(b);
    if (double(ia) == a && double(ib) == b) return std::copysign(double(ia % ib), a);
  }
  return std::fmod(a, b);
}

inline double jsMin() { return std::numeric_limits<double>::infinity(); }
inline double jsMin(double a) { return a; }
inline double jsMin(double a, double b) {
  if (std::isnan(a) || std::isnan(b)) return std::numeric_limits<double>::quiet_NaN();
  if (a == b) return std::signbit(a) ? a : b;
  return a < b ? a : b;
}
template <class... R>
inline double jsMin(double a, double b, R... r) { return jsMin(jsMin(a, b), r...); }
inline double jsMax() { return -std::numeric_limits<double>::infinity(); }
inline double jsMax(double a) { return a; }
inline double jsMax(double a, double b) {
  if (std::isnan(a) || std::isnan(b)) return std::numeric_limits<double>::quiet_NaN();
  if (a == b) return std::signbit(a) ? b : a;
  return a > b ? a : b;
}
template <class... R>
inline double jsMax(double a, double b, R... r) { return jsMax(jsMax(a, b), r...); }
inline double minOf(const Arr<double>* a) {
  double m = jsMin();
  for (uint32_t i = 0; i < a->n; i++) m = jsMin(m, a->d[i]);
  return m;
}
inline double maxOf(const Arr<double>* a) {
  double m = jsMax();
  for (uint32_t i = 0; i < a->n; i++) m = jsMax(m, a->d[i]);
  return m;
}

/** Math.round: the nearest integer, a half up (toward +infinity). */
inline double jsRound(double x) {
  if (!std::isfinite(x) || x == 0) return x;
  if (x > 0 && x < 0.5) return 0.0;
  if (x < 0 && x >= -0.5) return -0.0;
  double r = std::floor(x);
  if (x - r >= 0.5) r += 1.0;
  return r;
}
inline double jsSign(double x) {
  if (std::isnan(x) || x == 0) return x;
  return x > 0 ? 1.0 : -1.0;
}
inline bool isFinite(double v) { return std::isfinite(v); }
inline bool isInteger(double v) { return std::isfinite(v) && std::trunc(v) == v; }

/** Math.hypot over an array (spread arguments). */
/**
 * Math.pow and `**`: V8's pow (jsmath.h), memoised per thread. Shading raises the same
 * colour channels to the same powers per vertex; a hit returns the very bits a call
 * would, so the cache changes nothing but the time.
 */
inline double powJs(double x, double y) {
  if (y == 2) return x * x;  // what V8's pow returns for a square
  struct Entry {
    uint64_t x, y;
    double r;
  };
  thread_local Entry cache[256] = {};
  thread_local bool primed = false;
  if (!primed) [[unlikely]] {
    for (auto& e : cache) e = {~uint64_t(0), ~uint64_t(0), 0};  // NaN bits no pow call stores
    primed = true;
  }
  uint64_t bx, by;
  std::memcpy(&bx, &x, 8);
  std::memcpy(&by, &y, 8);
  uint64_t h = (bx ^ (by * 0x9E3779B97F4A7C15ull)) * 0xBF58476D1CE4E5B9ull;
  Entry& e = cache[h >> 56];
  if (e.x == bx && e.y == by) return e.r;
  const double r = jsmath::pow(x, y);
  e = {bx, by, r};
  return r;
}

inline double hypotOf(const Arr<double>* a) { return jsmath::hypotN(a->d, a->n); }
template <uint32_t N>
inline double hypotOf(const Tup<double, N>& t) { return jsmath::hypotN(t.d, N); }
template <uint32_t N>
inline double minOf(const Tup<double, N>& t) {
  double m = jsMin();
  for (uint32_t i = 0; i < N; i++) m = jsMin(m, t.d[i]);
  return m;
}
template <uint32_t N>
inline double maxOf(const Tup<double, N>& t) {
  double m = jsMax();
  for (uint32_t i = 0; i < N; i++) m = jsMax(m, t.d[i]);
  return m;
}

/** `typeof x === "number"` of a value whose static type says so. */
inline constexpr double kEpsilon = 2.220446049250313e-16;

// ---------------------------------------------------------------------------
// Unions of a number or a function, and other two-member unions

/** A value that is one of two types (`number | ((j: number) => number)`), tagged. */
template <class A, class B>
struct Union {
  A a{};
  B b{};
  uint8_t tag = 0;  // 0 none (undefined), 1 a, 2 b
  constexpr Union() = default;
  constexpr Union(std::nullptr_t) {}
  Union(A x) : a(x), tag(1) {}
  Union(B x) : b(x), tag(2) {}
  template <class L, class = std::enable_if_t<!std::is_same_v<std::decay_t<L>, A> && !std::is_same_v<std::decay_t<L>, B> &&
                                                !std::is_same_v<std::decay_t<L>, Union> && std::is_constructible_v<B, L>>>
  Union(L l) : b(B(l)), tag(2) {}
  bool isA() const { return tag == 1; }
  bool isB() const { return tag == 2; }
};
template <class A, class B>
inline bool isNullish(const Union<A, B>& u) { return u.tag == 0; }
template <class T>
struct IsUnion : std::false_type {};
template <class A, class B>
struct IsUnion<Union<A, B>> : std::true_type {};
/** `u === x`: the union holds a value of x's own type, equal to it (`1 === true` is false, as in JavaScript). */
template <class A, class B, class X>
inline bool unionEq(const Union<A, B>& u, const X& x) {
  if constexpr (IsUnion<X>::value) {
    if (u.tag != x.tag) return false;
    return u.tag == 0 || (u.tag == 1 ? unionEq(u, x.a) : unionEq(u, x.b));
  } else {
    if (u.tag == 1) {
      if constexpr (std::is_same_v<std::decay_t<X>, A>) return u.a == x;
      else if constexpr (IsUnion<A>::value) return unionEq(u.a, x);
      else return false;
    }
    if (u.tag == 2) {
      if constexpr (std::is_same_v<std::decay_t<X>, B>) return u.b == x;
      else if constexpr (IsUnion<B>::value) return unionEq(u.b, x);
      else return false;
    }
    return false;
  }
}
template <class A, class B>
inline bool truthy(const Union<A, B>& u) { return u.tag == 1 ? truthy(u.a) : u.tag == 2 ? truthy(u.b) : false; }

// ---------------------------------------------------------------------------
// Helpers the generated code names

/** `undefined` as a value of type T: NaN, null, an empty Opt or Fn. */
template <class T>
inline T undef() {
  if constexpr (std::is_same_v<T, double>) return std::numeric_limits<double>::quiet_NaN();
  else return T{};
}

/** `new C(args)`: the object in the arena, its constructor run. */
template <class C, class... A>
inline C* construct(A&&... a) {
  C* c = make<C>();
  c->__ctor(std::forward<A>(a)...);
  return c;
}

/** `rec[k]` as an assignment target: the slot, made when absent. */
template <class V>
inline V& refRec(Rec<V>* r, Str k) {
  V* v = r->get(k);
  return v ? *v : r->set(k, undef<V>());
}

/** `map[k]` as an assignment target (a number-keyed record): the slot, made when absent. */
template <class K, class V>
inline V& refMap(Map<K, V>* m, const std::type_identity_t<K>& k) {
  V* v = m->get(k);
  return v ? *v : m->set(k, undef<V>());
}
/** `map.clear()` */
template <class K, class V>
inline void clear(Table<K, V>* t) {
  if (t->perm && !initializing()) [[unlikely]] frozenWrite();
  t->n = t->live = 0;
  t->index = nullptr;
  t->indexCap = 0;
}
/** `map.entries()` as an array of [key, value]. */
template <class K, class V>
inline Arr<HTup<K, V>>* tableEntries(Table<K, V>* t) {
  auto* r = Arr<HTup<K, V>>::make(t->live);
  t->each([&](const K& k, V& v) { r->push1(HTup<K, V>::of(k, v)); });
  return r;
}
/** `a.keys()` of an array as an array of its indices. */
template <class T>
inline Arr<double>* indices(const Arr<T>* a) {
  auto* r = Arr<double>::make(a->n);
  for (uint32_t i = 0; i < a->n; i++) r->d[r->n++] = double(i);
  return r;
}
/** `a.localeCompare(b)` for ASCII words: case folded first, then lower before upper, as ICU orders them. */
inline double localeCompare(Str a, Str b) {
  auto fold = [](char c) { return c >= 'A' && c <= 'Z' ? char(c + 32) : c; };
  auto va = a.view(), vb = b.view();
  size_t n = std::min(va.size(), vb.size());
  for (size_t i = 0; i < n; i++) {
    char x = fold(va[i]), y = fold(vb[i]);
    if (x != y) return x < y ? -1.0 : 1.0;
  }
  if (va.size() != vb.size()) return va.size() < vb.size() ? -1.0 : 1.0;
  for (size_t i = 0; i < n; i++)
    if (va[i] != vb[i]) return va[i] > vb[i] ? -1.0 : 1.0;  // lower case first
  return 0;
}

/** `{...a}` into a record. */
template <class V>
inline void assignRec(Rec<V>* dst, Rec<V>* src) {
  if (!src) return;
  src->each([&](const Str& k, const V& v) { dst->set(k, v); });
}

/** `opt === x`: false while undefined. */
template <class T, class U>
inline bool optEq(Opt<T> o, U x) { return o.has && o.v == x; }
/** `a === b` of two optional values: both absent, or both present and equal. */
template <class T, class U>
inline bool optEq(Opt<T> a, Opt<U> b) { return a.has == b.has && (!a.has || a.v == b.v); }

/** The falsy value of `a && b` as the expression's type. */
template <class R, class L>
inline R falsyAs(L l) {
  if constexpr (std::is_same_v<R, L>) return l;
  else if constexpr (std::is_constructible_v<R, L>) return R(l);
  else return R{};
}

template <class T>
inline Str toStrOpt(Opt<T> o) { return o.has ? toStr(o.v) : Str("undefined"); }

inline bool startsWith(Str s, Str p) { return p.n == 0 || (s.n >= p.n && std::memcmp(s.p, p.p, p.n) == 0); }
inline bool endsWith(Str s, Str p) { return p.n == 0 || (s.n >= p.n && std::memcmp(s.p + s.n - p.n, p.p, p.n) == 0); }
inline bool strIncludes(Str s, Str p) { return s.view().find(p.view()) != std::string_view::npos; }
/** `s[i]` and `s.charAt(i)`: one character (a byte: the strings the generator indexes are ASCII). */
inline Str charAt(Str s, double i) {
  if (!(i >= 0 && i < double(s.n))) return Str("");
  return Str(s.p + uint32_t(i), 1);
}
inline double charCodeAt(Str s, double i) {
  if (!(i >= 0 && i < double(s.n))) return std::numeric_limits<double>::quiet_NaN();
  return double(uint8_t(s.p[uint32_t(i)]));
}
/** `s.toUpperCase()` / `s.toLowerCase()`: ASCII, Latin-1, Latin Extended-A, Greek and
 * Cyrillic as JavaScript maps them (the titles and lettering the models draw). */
Str toUpperCase(Str s);
Str toLowerCase(Str s);
inline Str repeat(Str s, double n) {
  std::string r;
  for (double i = 0; i < n; i++) r += s.view();
  return strOf(r);
}
inline Str padStart(Str s, double len, Str fill = Str(" ")) {
  if (double(s.n) >= len || fill.n == 0) return s;
  std::string pad;
  while (double(pad.size() + s.n) < len) pad += fill.view();
  pad.resize(size_t(len) - s.n);
  return strOf(pad + std::string(s.view()));
}
inline Str padEnd(Str s, double len, Str fill = Str(" ")) {
  if (double(s.n) >= len || fill.n == 0) return s;
  std::string r(s.view());
  while (double(r.size()) < len) r += fill.view();
  r.resize(size_t(len));
  return strOf(r);
}
inline double strIndexOf(Str s, Str p) {
  auto k = s.view().find(p.view());
  return k == std::string_view::npos ? -1.0 : double(k);
}
inline double strLastIndexOf(Str s, Str p) {
  auto k = s.view().rfind(p.view());
  return k == std::string_view::npos ? -1.0 : double(k);
}
inline bool isJsSpace(char c) { return c == ' ' || c == '\t' || c == '\n' || c == '\r' || c == '\v' || c == '\f'; }
inline Str trim(Str s) {
  uint32_t a = 0, b = s.n;
  while (a < b && isJsSpace(s.p[a])) a++;
  while (b > a && isJsSpace(s.p[b - 1])) b--;
  return Str(s.p + a, b - a);
}
/** The bytes of the code point starting at byte i of `s` (its UTF-8 sequence). */
inline uint32_t charLen(Str s, uint32_t i) {
  uint32_t k = 1;
  while (i + k < s.n && (uint8_t(s.p[i + k]) & 0xC0) == 0x80) k++;
  return k;
}
/** The code point starting at byte i of `s`: what `for (const ch of s)` reads there. */
inline Str codePointAt(Str s, uint32_t i) { return Str(s.p + i, charLen(s, i)); }
/** `[...s]`: the characters of `s`, one code point each (UTF-8 sequences kept whole). */
inline Arr<Str>* chars(Str s) {
  auto* r = Arr<Str>::make();
  for (uint32_t i = 0; i < s.n; i += charLen(s, i)) r->push1(codePointAt(s, i));
  return r;
}
/** `s.split(sep)` with a string separator. */
inline Arr<Str>* split(Str s, Str sep) {
  auto* r = Arr<Str>::make();
  if (sep.n == 0) {
    for (uint32_t i = 0; i < s.n; i++) r->push1(Str(s.p + i, 1));
    return r;
  }
  auto v = s.view();
  size_t from = 0;
  for (;;) {
    size_t k = v.find(sep.view(), from);
    if (k == std::string_view::npos) {
      r->push1(Str(s.p + from, uint32_t(v.size() - from)));
      return r;
    }
    r->push1(Str(s.p + from, uint32_t(k - from)));
    from = k + sep.n;
  }
}
/** `s.replace(a, b)` with a string pattern: the first occurrence; `replaceAll` every one. */
inline Str replaceStr(Str s, Str a, Str b, bool all) {
  auto v = s.view();
  std::string r;
  size_t from = 0;
  for (;;) {
    size_t k = v.find(a.view(), from);
    if (k == std::string_view::npos) break;
    r += v.substr(from, k - from);
    r += b.view();
    from = k + a.n;
    if (!all) break;
    if (a.n == 0) {
      if (from < v.size()) r += v[from];
      from++;
      if (from > v.size()) break;
    }
  }
  if (from <= v.size()) r += v.substr(from);
  return strOf(r);
}

// ---------------------------------------------------------------------------
// Regular expressions: a backtracking engine for the ECMAScript subset the
// generator writes (classes, groups, alternation, greedy and lazy quantifiers,
// anchors, \b; flags i and g), on ASCII text.

struct RegexProgram;
/** A compiled regular expression literal (made once per literal, kept for the process). */
struct Regex {
  const RegexProgram* prog = nullptr;
  bool global = false;
};
/** The literal `/body/flags`, compiled on first use and cached by its text. */
Regex regexOf(Str body, bool icase, bool global);
bool reTest(Regex re, Str s);
/** `s.search(re)` */
double reSearch(Regex re, Str s);
/** `s.match(re)` / `re.exec(s)`: the match and its groups, every match with g, or null. */
Arr<Str>* reMatch(Regex re, Str s);
/** `s.replace(re, by)`: `$&`, `$1`..`$9` and `$$` in `by`; every match with g. */
Str reReplace(Regex re, Str s, Str by, bool all);
/** `s.replace(re, fn)`: fn gets the match and its groups (as an array) and gives the replacement. */
Str reReplaceFn(Regex re, Str s, bool all, Fn<Str(Arr<Str>*)> fn);
/** `s.split(re)`, captured groups spliced in as JavaScript does. */
Arr<Str>* reSplit(Regex re, Str s);
inline bool truthy(Regex r) { return r.prog != nullptr; }
inline bool isNullish(Regex r) { return r.prog == nullptr; }

/** `n.toString(radix)` for an integer radix 2..36 (integers only: the generator prints colours and ids). */
inline Str toStrRadix(double v, double radix) {
  int r = int(radix);
  if (r == 10 || !std::isfinite(v) || v != std::trunc(v)) return toStr(v);
  bool neg = v < 0;
  double a = std::fabs(v);
  std::string s;
  do {
    int d = int(std::fmod(a, r));
    s += char(d < 10 ? '0' + d : 'a' + d - 10);
    a = std::floor(a / r);
  } while (a > 0);
  if (neg) s += '-';
  std::reverse(s.begin(), s.end());
  return strOf(s);
}
template <class T, class V>
inline double lastIndexOf(const Arr<T>* a, V v) {
  for (uint32_t i = a->n; i-- > 0;)
    if (a->d[i] == T(v)) return double(i);
  return -1;
}
template <class T, class F>
inline typename Nullable<T>::type findLast(Arr<T>* a, F f) {
  for (uint32_t i = a->n; i-- > 0;) {
    T x = a->d[i];
    if (truthy(callback(f, x, i))) return x;
  }
  return typename Nullable<T>::type{};
}
template <class T, class F>
inline double findLastIndex(Arr<T>* a, F f) {
  for (uint32_t i = a->n; i-- > 0;) {
    T x = a->d[i];
    if (truthy(callback(f, x, i))) return double(i);
  }
  return -1;
}
/** `a.at(i)`: a negative index counts from the end. */
template <class T>
inline typename Nullable<T>::type atRel(const Arr<T>* a, double i) {
  double k = toInteger(i);
  if (k < 0) k += a->n;
  if (k >= 0 && k < double(a->n)) return a->d[uint32_t(k)];
  return typename Nullable<T>::type{};
}

/** JSON.stringify of a number and of a string. */
inline std::string jsonNum(double v) { return std::isfinite(v) ? numberToString(v) : std::string("null"); }
inline std::string jsonStr(Str s) {
  if (s.isNull()) return "null";
  std::string r = "\"";
  for (char c : s.view()) {
    switch (c) {
      case '"': r += "\\\""; break;
      case '\\': r += "\\\\"; break;
      case '\n': r += "\\n"; break;
      case '\r': r += "\\r"; break;
      case '\t': r += "\\t"; break;
      case '\b': r += "\\b"; break;
      case '\f': r += "\\f"; break;
      default:
        if ((unsigned char)c < 0x20) {
          char buf[8];
          std::snprintf(buf, sizeof buf, "\\u%04x", unsigned(c));
          r += buf;
        } else r += c;
    }
  }
  return r + "\"";
}

/** `a.unshift(...v)` */
template <class T, class... V>
inline double unshift(Arr<T>* a, V... v) {
  constexpr uint32_t k = uint32_t(sizeof...(V));
  a->reserve(a->n + k);
  std::memmove(static_cast<void*>(a->d + k), a->d, sizeof(T) * a->n);
  uint32_t i = 0;
  ((a->d[i++] = T(v)), ...);
  a->n += k;
  return double(a->n);
}
/** `a.flat()` of an array of arrays. */
template <class T>
inline Arr<T>* flat(Arr<Arr<T>*>* a) {
  auto* r = Arr<T>::make();
  for (uint32_t i = 0; i < a->n; i++) pushAll(r, a->d[i]);
  return r;
}
template <class T, uint32_t N>
inline Arr<T>* flat(Arr<Tup<T, N>>* a) {
  auto* r = Arr<T>::make(a->n * N);
  for (uint32_t i = 0; i < a->n; i++) pushAll(r, a->d[i]);
  return r;
}
inline double fround(double v) { return double(float(v)); }
Str toFixed(double v, double digits);

}  // namespace rif
