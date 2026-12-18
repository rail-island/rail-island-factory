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
#include <cstdlib>
#include <charconv>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <initializer_list>
#include <limits>
#include <new>
#include <stdexcept>
#include <string>
#include <string_view>
#include <type_traits>
#include <utility>

#include "rif/jsmath.h"

namespace rif {

// ---------------------------------------------------------------------------
// The arena

/** A bump allocator: blocks of 64 KiB and more, freed together. */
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

  /** Bytes taken from the system so far. */
  size_t bytes() const { return bytes_; }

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

/** One build's arena, current on this thread while the scope lives. */
class BuildScope {
 public:
  BuildScope() : scope_(arena_) {}
  Arena& arena() { return arena_; }

 private:
  Arena arena_;
  ArenaScope scope_;
};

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
        return static_cast<R>(d(std::forward<A>(a)...));
      } else {
        return static_cast<R>((*static_cast<D*>(e))(std::forward<A>(a)...));
      }
    };
  }
  R operator()(A... a) const { return call(env, std::forward<A>(a)...); }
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

/** Calls `f(x, i)` or `f(x)`, whichever it takes (a JavaScript callback ignores what it does not name). */
template <class F, class T>
inline decltype(auto) callback(F& f, T& x, uint32_t i) {
  if constexpr (std::is_invocable_v<F&, T&, double>) return f(x, double(i));
  else return f(x);
}
template <class F, class A, class T>
inline decltype(auto) callback2(F& f, A& acc, T& x, uint32_t i) {
  if constexpr (std::is_invocable_v<F&, A&, T&, double>) return f(acc, x, double(i));
  else return f(acc, x);
}

template <class T, class F>
inline auto map(Arr<T>* a, F f) {
  using R = std::decay_t<decltype(callback(f, a->d[0], 0))>;
  uint32_t n = a->n;
  auto* r = Arr<R>::make(n);
  for (uint32_t i = 0; i < n && i < a->n; i++) r->d[r->n++] = callback(f, a->d[i], i);
  return r;
}
template <class R, class T, class F>
inline Arr<R>* mapTo(Arr<T>* a, F f) {
  uint32_t n = a->n;
  auto* r = Arr<R>::make(n);
  for (uint32_t i = 0; i < n && i < a->n; i++) r->d[r->n++] = R(callback(f, a->d[i], i));
  return r;
}
template <class T, class F>
inline void forEach(Arr<T>* a, F f) {
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n && i < a->n; i++) callback(f, a->d[i], i);
}
template <class T, class F>
inline Arr<T>* filter(Arr<T>* a, F f) {
  auto* r = Arr<T>::make();
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n && i < a->n; i++) {
    T x = a->d[i];
    if (truthy(callback(f, x, i))) r->push1(x);
  }
  return r;
}
template <class T, class F>
inline bool some(Arr<T>* a, F f) {
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n && i < a->n; i++)
    if (truthy(callback(f, a->d[i], i))) return true;
  return false;
}
template <class T, class F>
inline bool every(Arr<T>* a, F f) {
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n && i < a->n; i++)
    if (!truthy(callback(f, a->d[i], i))) return false;
  return true;
}
template <class T, class F>
inline double findIndex(Arr<T>* a, F f) {
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n; i++) {
    T x = i < a->n ? a->d[i] : undefinedOf<T>();
    if (truthy(callback(f, x, i))) return double(i);
  }
  return -1;
}
template <class T, class F>
inline typename Nullable<T>::type find(Arr<T>* a, F f) {
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n; i++) {
    T x = i < a->n ? a->d[i] : undefinedOf<T>();
    if (truthy(callback(f, x, i))) return x;
  }
  return typename Nullable<T>::type{};
}
template <class T, class F, class A>
inline A reduce(Arr<T>* a, F f, A init) {
  A acc = init;
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n && i < a->n; i++) acc = A(callback2(f, acc, a->d[i], i));
  return acc;
}
template <class T, class F>
inline T reduce1(Arr<T>* a, F f) {
  if (!a->n) throw Error("Reduce of empty array with no initial value");
  T acc = a->d[0];
  uint32_t n = a->n;
  for (uint32_t i = 1; i < n && i < a->n; i++) acc = T(callback2(f, acc, a->d[i], i));
  return acc;
}
template <class T, class F>
inline auto flatMap(Arr<T>* a, F f) {
  using RA = std::decay_t<decltype(callback(f, a->d[0], 0))>;
  using R = std::remove_pointer_t<RA>;
  using E = std::decay_t<decltype(std::declval<R>().d[0])>;
  auto* r = Arr<E>::make();
  uint32_t n = a->n;
  for (uint32_t i = 0; i < n && i < a->n; i++) pushAll(r, static_cast<const Arr<E>*>(callback(f, a->d[i], i)));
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
  int32_t* index = nullptr;  // open addressing over entry indices, when large
  uint32_t indexCap = 0;

  static Table* make() { return rif::make<Table>(); }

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
    index = static_cast<int32_t*>(allocRaw(sizeof(int32_t) * indexCap, alignof(int32_t)));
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
    int32_t i = findSlot(k);
    if (i >= 0) {
      e[i].value = v;
      return e[i].value;
    }
    if (n == cap) {
      uint32_t c = cap ? cap * 2 : 8;
      auto* ne = static_cast<Entry*>(allocRaw(sizeof(Entry) * c, alignof(Entry)));
      if (n) std::memcpy(static_cast<void*>(ne), e, sizeof(Entry) * n);
      e = ne;
      cap = c;
    }
    e[n] = Entry{k, v, true};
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

struct Unit {};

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
inline typename Nullable<V>::type get(Table<K, V>* t, const K& k) {
  V* v = t->get(k);
  if (!v) return typename Nullable<V>::type{};
  return *v;
}
/** `rec[k]` where the type promises the key (a record over a closed key set). */
template <class K, class V>
inline V getOr(Table<K, V>* t, const K& k) {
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

/** `{...a}` into a record. */
template <class V>
inline void assignRec(Rec<V>* dst, Rec<V>* src) {
  if (!src) return;
  src->each([&](const Str& k, const V& v) { dst->set(k, v); });
}

/** `opt === x`: false while undefined. */
template <class T, class U>
inline bool optEq(Opt<T> o, U x) { return o.has && o.v == x; }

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
inline double fround(double v) { return double(float(v)); }
Str toFixed(double v, double digits);

}  // namespace rif
