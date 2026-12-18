// The runtime's out-of-line parts (runtime.h): numbers to and from strings as
// JavaScript converts them.
#include "rif/runtime.h"

#include <cctype>
#include <charconv>
#include <cstdio>
#include <map>
#include <memory>
#include <mutex>
#include <vector>

namespace rif {

std::string numberToString(double v) {
  if (std::isnan(v)) return "NaN";
  if (v == 0) return "0";
  if (std::isinf(v)) return v > 0 ? "Infinity" : "-Infinity";
  std::string sign = v < 0 ? "-" : "";
  if (v < 0) v = -v;
  // the shortest round-trip digits, as ECMA-262 Number::toString asks
  char buf[64];
  auto res = std::to_chars(buf, buf + sizeof buf, v, std::chars_format::scientific);
  std::string sci(buf, res.ptr);
  size_t e = sci.find('e');
  std::string mant = sci.substr(0, e);
  int exp10 = std::atoi(sci.c_str() + e + 1);
  std::string digits;
  for (char c : mant)
    if (c != '.') digits += c;
  int k = int(digits.size());
  int n = exp10 + 1;  // the decimal point's position
  std::string s;
  if (k <= n && n <= 21) {
    s = digits + std::string(size_t(n - k), '0');
  } else if (0 < n && n <= 21) {
    s = digits.substr(0, size_t(n)) + "." + digits.substr(size_t(n));
  } else if (-6 < n && n <= 0) {
    s = "0." + std::string(size_t(-n), '0') + digits;
  } else {
    s = digits.substr(0, 1);
    if (k > 1) s += "." + digits.substr(1);
    s += (n - 1 >= 0 ? "e+" : "e-") + std::to_string(std::abs(n - 1));
  }
  return sign + s;
}

static int digitOf(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  if (c >= 'a' && c <= 'z') return c - 'a' + 10;
  if (c >= 'A' && c <= 'Z') return c - 'A' + 10;
  return 99;
}

static bool isSpace(char c) { return c == ' ' || c == '\t' || c == '\n' || c == '\r' || c == '\v' || c == '\f'; }

double parseInt(Str s, double radixArg) {
  std::string_view v = s.view();
  size_t i = 0;
  while (i < v.size() && isSpace(v[i])) i++;
  double sign = 1;
  if (i < v.size() && (v[i] == '+' || v[i] == '-')) {
    if (v[i] == '-') sign = -1;
    i++;
  }
  int radix = int(toInt32(radixArg));
  bool strip = true;
  if (radix != 0) {
    if (radix < 2 || radix > 36) return std::numeric_limits<double>::quiet_NaN();
    if (radix != 16) strip = false;
  } else {
    radix = 10;
  }
  if (strip && i + 1 < v.size() && v[i] == '0' && (v[i + 1] == 'x' || v[i + 1] == 'X')) {
    i += 2;
    radix = 16;
  }
  double r = 0;
  size_t start = i;
  for (; i < v.size(); i++) {
    int d = digitOf(v[i]);
    if (d >= radix) break;
    r = r * radix + d;
  }
  if (i == start) return std::numeric_limits<double>::quiet_NaN();
  return sign * r;
}

double toNumber(Str s) {
  std::string_view v = s.view();
  size_t a = 0, b = v.size();
  while (a < b && isSpace(v[a])) a++;
  while (b > a && isSpace(v[b - 1])) b--;
  v = v.substr(a, b - a);
  if (v.empty()) return 0;
  if (v == "Infinity" || v == "+Infinity") return std::numeric_limits<double>::infinity();
  if (v == "-Infinity") return -std::numeric_limits<double>::infinity();
  if (v.size() > 2 && v[0] == '0' && (v[1] == 'x' || v[1] == 'X' || v[1] == 'o' || v[1] == 'O' || v[1] == 'b' || v[1] == 'B')) {
    int radix = (v[1] == 'x' || v[1] == 'X') ? 16 : (v[1] == 'o' || v[1] == 'O') ? 8 : 2;
    double r = 0;
    for (size_t i = 2; i < v.size(); i++) {
      int d = digitOf(v[i]);
      if (d >= radix) return std::numeric_limits<double>::quiet_NaN();
      r = r * radix + d;
    }
    return r;
  }
  std::string_view body = v;
  if (!body.empty() && body[0] == '+') {
    body.remove_prefix(1);
    // one sign only: "++1" and "+-1" are NaN (strtod would read the second sign)
    if (!body.empty() && (body[0] == '+' || body[0] == '-')) return std::numeric_limits<double>::quiet_NaN();
  }
  for (char c : body)
    if (!((c >= '0' && c <= '9') || c == '.' || c == 'e' || c == 'E' || c == '-' || c == '+')) return std::numeric_limits<double>::quiet_NaN();
  // A StrDecimalLiteral: digits, a point and an exponent only (the filter above), so
  // strtod sees no "inf", "nan" or hex form. strtod rather than std::from_chars:
  // Apple's libc++ has floating-point from_chars only from macOS 26. strtod reads the
  // locale's decimal point; the runtime never calls setlocale, so the "C" locale
  // (a '.') applies. Its errno is ignored on purpose: past the range it returns
  // +-HUGE_VAL (Infinity) and below it 0 or a denormal, as Number("1e400") and
  // Number("1e-400") do. Anything strtod leaves unread ("1e", "1-2", "--1") is NaN.
  std::string text(body);
  const char* begin = text.c_str();
  char* end = nullptr;
  const double r = std::strtod(begin, &end);
  if (text.empty() || end != begin + text.size()) return std::numeric_limits<double>::quiet_NaN();
  return r;
}

}  // namespace rif

namespace rif {

Str toFixed(double v, double digits) {
  // Number.prototype.toFixed: the exact value rounded to `digits` decimals; past 1e21
  // it prints as toString does.
  if (std::isnan(v)) return Str("NaN");
  if (std::fabs(v) >= 1e21) return strOf(numberToString(v));
  int f = int(digits);
  char buf[400];
  if (v == 0) v = 0;  // -0 prints without its sign; (-0.001).toFixed(2) keeps it: "-0.00"
  int n = std::snprintf(buf, sizeof buf, "%.*f", f, v);
  return strOf(std::string_view(buf, size_t(n)));
}

// ---------------------------------------------------------------------------
// Regular expressions

namespace {

struct Node {
  enum Kind { Char, Any, Class, Start, End, WordB, NotWordB, Group, Alt, Repeat, Backref } kind = Char;
  Node() = default;
  explicit Node(Kind k) : kind(k) {}
  char c = 0;
  bool neg = false;
  std::vector<std::pair<unsigned char, unsigned char>> ranges;  // Class
  std::vector<std::vector<int>> alts;                            // Alt: sequences of node indices
  int child = -1;                                                // Group, Repeat: an Alt node
  int group = -1;                                                // Group: capture index or -1
  int min = 0, max = -1;                                         // Repeat
  bool lazy = false;
};

}  // namespace

struct RegexProgram {
  std::vector<Node> nodes;
  int root = -1;
  int groups = 0;
  bool icase = false;
};

namespace {

// One code point of UTF-8 at s[i], advancing i (a stray byte reads as itself).
uint32_t decodeUtf8(std::string_view s, size_t& i) {
  const uint8_t c = uint8_t(s[i]);
  const int len = c < 0x80 ? 1 : (c >> 5) == 6 ? 2 : (c >> 4) == 14 ? 3 : (c >> 3) == 30 ? 4 : 1;
  if (len == 1 || i + size_t(len) > s.size()) {
    i += 1;
    return c;
  }
  uint32_t cp = c & (0x7F >> len);
  for (int k = 1; k < len; k++) cp = (cp << 6) | (uint8_t(s[i + size_t(k)]) & 0x3F);
  i += size_t(len);
  return cp;
}

void encodeUtf8(uint32_t cp, std::string& out) {
  if (cp < 0x80) {
    out += char(cp);
  } else if (cp < 0x800) {
    out += char(0xC0 | (cp >> 6));
    out += char(0x80 | (cp & 0x3F));
  } else if (cp < 0x10000) {
    out += char(0xE0 | (cp >> 12));
    out += char(0x80 | ((cp >> 6) & 0x3F));
    out += char(0x80 | (cp & 0x3F));
  } else {
    out += char(0xF0 | (cp >> 18));
    out += char(0x80 | ((cp >> 12) & 0x3F));
    out += char(0x80 | ((cp >> 6) & 0x3F));
    out += char(0x80 | (cp & 0x3F));
  }
}

// Latin Extended-A pairs: upper case at the even code points from U+0100, except the
// runs U+0139..U+0148 and U+0179..U+017E, where it is at the odd ones.
bool latinAOddUpper(uint32_t cp) { return (cp >= 0x139 && cp <= 0x148) || (cp >= 0x179 && cp <= 0x17E); }
bool latinAPaired(uint32_t cp) { return cp >= 0x100 && cp <= 0x17E && cp != 0x130 && cp != 0x131 && cp != 0x138 && cp != 0x149; }

uint32_t upperOf(uint32_t cp) {
  if (cp >= 'a' && cp <= 'z') return cp - 32;
  if (cp < 0x80) return cp;
  if (cp == 0xB5) return 0x39C;
  if (cp >= 0xE0 && cp <= 0xFE && cp != 0xF7) return cp - 32;
  if (cp == 0xFF) return 0x178;
  if (cp == 0x131) return 'I';
  if (cp == 0x17F) return 'S';
  if (latinAPaired(cp)) {
    const bool lower = latinAOddUpper(cp) ? (cp % 2 == 0) : (cp % 2 == 1);
    return lower ? cp - 1 : cp;
  }
  if (cp == 0x3C2) return 0x3A3;
  if (cp >= 0x3B1 && cp <= 0x3CB) return cp - 32;
  if (cp == 0x3AC) return 0x386;
  if (cp >= 0x3AD && cp <= 0x3AF) return cp - 37;
  if (cp == 0x3CC) return 0x38C;
  if (cp == 0x3CD || cp == 0x3CE) return cp - 63;
  if (cp >= 0x430 && cp <= 0x44F) return cp - 32;
  if (cp >= 0x450 && cp <= 0x45F) return cp - 80;
  return cp;
}

uint32_t lowerOf(uint32_t cp) {
  if (cp >= 'A' && cp <= 'Z') return cp + 32;
  if (cp < 0x80) return cp;
  if (cp >= 0xC0 && cp <= 0xDE && cp != 0xD7) return cp + 32;
  if (cp == 0x178) return 0xFF;
  if (cp == 0x130) return 'i';  // JavaScript gives "i\u0307"; written below
  if (latinAPaired(cp)) {
    const bool upper = latinAOddUpper(cp) ? (cp % 2 == 1) : (cp % 2 == 0);
    return upper ? cp + 1 : cp;
  }
  if (cp >= 0x391 && cp <= 0x3AB && cp != 0x3A2) return cp + 32;
  if (cp == 0x386) return 0x3AC;
  if (cp >= 0x388 && cp <= 0x38A) return cp + 37;
  if (cp == 0x38C) return 0x3CC;
  if (cp == 0x38E || cp == 0x38F) return cp + 63;
  if (cp >= 0x410 && cp <= 0x42F) return cp + 32;
  if (cp >= 0x400 && cp <= 0x40F) return cp + 80;
  return cp;
}

bool isAscii(Str s) {
  for (uint32_t i = 0; i < s.n; i++)
    if (uint8_t(s.p[i]) >= 0x80) return false;
  return true;
}

}  // namespace

Str toUpperCase(Str s) {
  std::string r;
  r.reserve(s.n);
  if (isAscii(s)) {
    for (char c : s.view()) r += c >= 'a' && c <= 'z' ? char(c - 32) : c;
    return strOf(r);
  }
  const std::string_view v = s.view();
  for (size_t i = 0; i < v.size();) {
    const uint32_t cp = decodeUtf8(v, i);
    if (cp == 0xDF) r += "SS";
    else if (cp == 0x149) r += "\xCA\xBCN";
    else encodeUtf8(upperOf(cp), r);
  }
  return strOf(r);
}

Str toLowerCase(Str s) {
  std::string r;
  r.reserve(s.n);
  if (isAscii(s)) {
    for (char c : s.view()) r += c >= 'A' && c <= 'Z' ? char(c + 32) : c;
    return strOf(r);
  }
  const std::string_view v = s.view();
  for (size_t i = 0; i < v.size();) {
    const uint32_t cp = decodeUtf8(v, i);
    encodeUtf8(lowerOf(cp), r);
    if (cp == 0x130) r += "\xCC\x87";
  }
  return strOf(r);
}

namespace {

struct Parser {
  std::string_view p;
  size_t i = 0;
  RegexProgram& prog;

  [[noreturn]] void bad(const char* why) { throw std::logic_error(std::string("rif regex: ") + why + " in /" + std::string(p) + "/"); }
  bool more() const { return i < p.size(); }
  int add(Node n) {
    prog.nodes.push_back(std::move(n));
    return int(prog.nodes.size() - 1);
  }

  static void classEscape(char e, std::vector<std::pair<unsigned char, unsigned char>>& r, bool& neg) {
    auto digits = [&] { r.push_back({'0', '9'}); };
    auto word = [&] {
      r.push_back({'a', 'z'});
      r.push_back({'A', 'Z'});
      r.push_back({'0', '9'});
      r.push_back({'_', '_'});
    };
    auto space = [&] {
      for (unsigned char c : {' ', '\t', '\n', '\r', '\v', '\f'}) r.push_back({c, c});
    };
    switch (e) {
      case 'd': digits(); break;
      case 'w': word(); break;
      case 's': space(); break;
      case 'D': digits(); neg = true; break;
      case 'W': word(); neg = true; break;
      case 'S': space(); neg = true; break;
      default: break;
    }
  }
  static char simpleEscape(char e) {
    switch (e) {
      case 'n': return '\n';
      case 't': return '\t';
      case 'r': return '\r';
      case 'v': return '\v';
      case 'f': return '\f';
      case '0': return '\0';
      default: return e;
    }
  }

  int alternation() {
    Node alt{Node::Alt};
    alt.alts.emplace_back();
    while (more() && p[i] != ')') {
      if (p[i] == '|') {
        i++;
        alt.alts.emplace_back();
        continue;
      }
      int a = atom();
      a = quantified(a);
      alt.alts.back().push_back(a);
    }
    return add(std::move(alt));
  }

  int quantified(int a) {
    if (!more()) return a;
    int mn = -1, mx = -1;
    char q = p[i];
    if (q == '*') mn = 0, mx = -1, i++;
    else if (q == '+') mn = 1, mx = -1, i++;
    else if (q == '?') mn = 0, mx = 1, i++;
    else if (q == '{') {
      size_t j = i + 1;
      int a1 = 0, b1 = -1;
      bool d1 = false;
      while (j < p.size() && std::isdigit((unsigned char)p[j])) a1 = a1 * 10 + (p[j++] - '0'), d1 = true;
      if (!d1) return a;  // a literal brace
      if (j < p.size() && p[j] == '}') b1 = a1;
      else if (j < p.size() && p[j] == ',') {
        j++;
        if (j < p.size() && p[j] == '}') b1 = -1;
        else {
          b1 = 0;
          while (j < p.size() && std::isdigit((unsigned char)p[j])) b1 = b1 * 10 + (p[j++] - '0');
        }
      } else return a;
      if (j >= p.size() || p[j] != '}') bad("bad quantifier");
      i = j + 1;
      mn = a1, mx = b1;
    } else return a;
    Node r{Node::Repeat};
    r.child = a;
    r.min = mn;
    r.max = mx;
    if (more() && p[i] == '?') r.lazy = true, i++;
    return add(std::move(r));
  }

  int atom() {
    char c = p[i++];
    switch (c) {
      case '.': return add(Node{Node::Any});
      case '^': return add(Node{Node::Start});
      case '$': return add(Node{Node::End});
      case '(': {
        int group = -1;
        if (more() && p[i] == '?') {
          if (i + 1 < p.size() && p[i + 1] == ':') i += 2;
          else bad("lookaround");
        } else group = ++prog.groups;
        int inner = alternation();
        if (!more() || p[i] != ')') bad("unclosed group");
        i++;
        Node g{Node::Group};
        g.child = inner;
        g.group = group;
        return add(std::move(g));
      }
      case '[': {
        Node n{Node::Class};
        if (more() && p[i] == '^') n.neg = true, i++;
        bool first = true;
        while (more() && (p[i] != ']' || first)) {
          first = false;
          unsigned char lo;
          if (p[i] == '\\') {
            char e = p[i + 1];
            i += 2;
            if (std::strchr("dwsDWS", e)) {
              bool neg = false;
              std::vector<std::pair<unsigned char, unsigned char>> r;
              classEscape(e, r, neg);
              if (neg) bad("negated class escape in a class");
              n.ranges.insert(n.ranges.end(), r.begin(), r.end());
              continue;
            }
            lo = (unsigned char)simpleEscape(e);
          } else lo = (unsigned char)p[i++];
          unsigned char hi = lo;
          if (i + 1 < p.size() && p[i] == '-' && p[i + 1] != ']') {
            i++;
            if (p[i] == '\\') {
              hi = (unsigned char)simpleEscape(p[i + 1]);
              i += 2;
            } else hi = (unsigned char)p[i++];
          }
          n.ranges.push_back({lo, hi});
        }
        if (!more()) bad("unclosed class");
        i++;
        return add(std::move(n));
      }
      case '\\': {
        if (!more()) bad("trailing backslash");
        char e = p[i++];
        if (e == 'b') return add(Node{Node::WordB});
        if (e == 'B') return add(Node{Node::NotWordB});
        if (e >= '1' && e <= '9') {
          Node n{Node::Backref};
          n.group = e - '0';
          return add(std::move(n));
        }
        if (std::strchr("dwsDWS", e)) {
          Node n{Node::Class};
          classEscape(e, n.ranges, n.neg);
          return add(std::move(n));
        }
        Node n{Node::Char};
        n.c = simpleEscape(e);
        return add(std::move(n));
      }
      default: {
        Node n{Node::Char};
        n.c = c;
        return add(std::move(n));
      }
    }
  }
};

char fold(char c) { return c >= 'A' && c <= 'Z' ? char(c + 32) : c; }
bool isWord(char c) { return std::isalnum((unsigned char)c) || c == '_'; }

// A non-owning callable reference: the matcher's continuations are type-erased
// so its mutually recursive members are not instantiated without end.
struct Cont {
  const void* obj;
  bool (*call)(const void*, size_t);
  template <class F>
  Cont(const F& f) : obj(&f), call([](const void* o, size_t p) { return (*static_cast<const F*>(o))(p); }) {}
  bool operator()(size_t p) const { return call(obj, p); }
};

struct Matcher {
  const RegexProgram& prog;
  std::string_view s;
  std::vector<long> caps;  // 2 per group, -1 unset

  bool classHas(const Node& n, char c) const {
    auto in = [&](char x) {
      for (auto& r : n.ranges)
        if ((unsigned char)x >= r.first && (unsigned char)x <= r.second) return true;
      return false;
    };
    bool hit = in(c);
    if (!hit && prog.icase) {
      char l = fold(c), u = (c >= 'a' && c <= 'z') ? char(c - 32) : c;
      hit = in(l) || in(u);
    }
    return hit != n.neg;
  }

  // continuation-passing: match node `n` at `pos`, then `k(pos')`
  bool node(int ni, size_t pos, Cont k) {
    const Node& n = prog.nodes[size_t(ni)];
    switch (n.kind) {
      case Node::Char:
        if (pos < s.size() && (s[pos] == n.c || (prog.icase && fold(s[pos]) == fold(n.c)))) return k(pos + 1);
        return false;
      case Node::Any:
        if (pos < s.size() && s[pos] != '\n' && s[pos] != '\r') return k(pos + 1);
        return false;
      case Node::Class:
        if (pos < s.size() && classHas(n, s[pos])) return k(pos + 1);
        return false;
      case Node::Start: return pos == 0 && k(pos);
      case Node::End: return pos == s.size() && k(pos);
      case Node::WordB:
      case Node::NotWordB: {
        bool a = pos > 0 && isWord(s[pos - 1]), b = pos < s.size() && isWord(s[pos]);
        return ((a != b) == (n.kind == Node::WordB)) && k(pos);
      }
      case Node::Backref: {
        long a = caps[size_t(2 * n.group)], b = caps[size_t(2 * n.group + 1)];
        if (a < 0 || b < 0) return k(pos);
        size_t len = size_t(b - a);
        if (pos + len > s.size()) return false;
        for (size_t j = 0; j < len; j++) {
          char x = s[size_t(a) + j], y = s[pos + j];
          if (!(x == y || (prog.icase && fold(x) == fold(y)))) return false;
        }
        return k(pos + len);
      }
      case Node::Group: {
        if (n.group < 0) return node(n.child, pos, k);
        long oa = caps[size_t(2 * n.group)], ob = caps[size_t(2 * n.group + 1)];
        bool ok = node(n.child, pos, [&](size_t e) {
          long sa = caps[size_t(2 * n.group)], sb = caps[size_t(2 * n.group + 1)];
          caps[size_t(2 * n.group)] = long(pos);
          caps[size_t(2 * n.group + 1)] = long(e);
          if (k(e)) return true;
          caps[size_t(2 * n.group)] = sa;
          caps[size_t(2 * n.group + 1)] = sb;
          return false;
        });
        if (!ok) caps[size_t(2 * n.group)] = oa, caps[size_t(2 * n.group + 1)] = ob;
        return ok;
      }
      case Node::Alt:
        for (auto& seq : n.alts)
          if (sequence(seq, 0, pos, k)) return true;
        return false;
      case Node::Repeat: return repeat(n, 0, pos, size_t(-1), k);
    }
    return false;
  }

  bool sequence(const std::vector<int>& seq, size_t at, size_t pos, Cont k) {
    if (at == seq.size()) return k(pos);
    return node(seq[at], pos, [&](size_t p2) { return sequence(seq, at + 1, p2, k); });
  }

  bool repeat(const Node& n, int count, size_t pos, size_t last, Cont k) {
    bool canMore = n.max < 0 || count < n.max;
    auto more = [&]() {
      if (!canMore || pos == last) return false;  // an empty iteration ends the loop
      return node(n.child, pos, [&](size_t p2) { return repeat(n, count + 1, p2, pos, k); });
    };
    if (count < n.min) return node(n.child, pos, [&](size_t p2) { return repeat(n, count + 1, p2, pos, k); });
    if (n.lazy) return k(pos) || more();
    return more() || k(pos);
  }

  /** The first match at or after `from`: fills caps (group 0 the whole match). */
  bool find(size_t from) {
    for (size_t start = from; start <= s.size(); start++) {
      caps.assign(size_t(2 * (prog.groups + 1)), -1);
      size_t endAt = 0;
      if (node(prog.root, start, [&](size_t e) {
            endAt = e;
            return true;
          })) {
        caps[0] = long(start);
        caps[1] = long(endAt);
        return true;
      }
    }
    return false;
  }
};

Str capStr(const Matcher& m, Str s, int g) {
  long a = m.caps[size_t(2 * g)], b = m.caps[size_t(2 * g + 1)];
  if (a < 0 || b < 0) return Str();
  return Str(s.p + a, uint32_t(b - a));
}

}  // namespace

Regex regexOf(Str body, bool icase, bool global) {
  static std::mutex mu;
  static std::map<std::pair<std::string, bool>, std::unique_ptr<RegexProgram>> cache;
  std::lock_guard<std::mutex> lock(mu);
  auto key = std::make_pair(std::string(body.view()), icase);
  auto it = cache.find(key);
  if (it == cache.end()) {
    auto prog = std::make_unique<RegexProgram>();
    prog->icase = icase;
    Parser ps{body.view(), 0, *prog};
    prog->root = ps.alternation();
    if (ps.more()) ps.bad("unbalanced parenthesis");
    it = cache.emplace(std::move(key), std::move(prog)).first;
  }
  return Regex{it->second.get(), global};
}

bool reTest(Regex re, Str s) {
  Matcher m{*re.prog, s.view(), {}};
  return m.find(0);
}

double reSearch(Regex re, Str s) {
  Matcher m{*re.prog, s.view(), {}};
  return m.find(0) ? double(m.caps[0]) : -1.0;
}

Arr<Str>* reMatch(Regex re, Str s) {
  Matcher m{*re.prog, s.view(), {}};
  if (!re.global) {
    if (!m.find(0)) return nullptr;
    auto* r = Arr<Str>::make();
    for (int g = 0; g <= re.prog->groups; g++) r->push1(capStr(m, s, g));
    return r;
  }
  auto* r = Arr<Str>::make();
  size_t from = 0;
  while (from <= s.n && m.find(from)) {
    r->push1(capStr(m, s, 0));
    from = size_t(m.caps[1]) + (m.caps[1] == m.caps[0] ? 1 : 0);
  }
  return r->n ? r : nullptr;
}

namespace {
template <class Sub>
Str replaceWith(Regex re, Str s, bool all, Sub sub) {
  Matcher m{*re.prog, s.view(), {}};
  std::string out;
  size_t from = 0, copied = 0;
  bool every = all || re.global;
  while (from <= s.n && m.find(from)) {
    out.append(s.p + copied, size_t(m.caps[0]) - copied);
    sub(m, out);
    copied = size_t(m.caps[1]);
    if (!every) break;
    if (m.caps[1] == m.caps[0]) {
      if (size_t(m.caps[1]) < s.n) out += s.p[m.caps[1]];
      copied = size_t(m.caps[1]) + 1;
      from = copied;
    } else from = copied;
  }
  if (copied < s.n) out.append(s.p + copied, s.n - copied);
  return strOf(out);
}
}  // namespace

Str reReplaceFn(Regex re, Str s, bool all, Fn<Str(Arr<Str>*)> fn) {
  return replaceWith(re, s, all, [&](const Matcher& m, std::string& out) {
    auto* args = Arr<Str>::make();
    for (int g = 0; g <= re.prog->groups; g++) args->push1(capStr(m, s, g));
    out += fn(args).view();
  });
}

Str reReplace(Regex re, Str s, Str by, bool all) {
  return replaceWith(re, s, all, [&](const Matcher& m, std::string& out) {
    auto b = by.view();
    for (size_t j = 0; j < b.size(); j++) {
      if (b[j] == '$' && j + 1 < b.size()) {
        char c = b[j + 1];
        if (c == '$') {
          out += '$';
          j++;
          continue;
        }
        if (c == '&') {
          out += capStr(m, s, 0).view();
          j++;
          continue;
        }
        if (c >= '1' && c <= '9' && c - '0' <= re.prog->groups) {
          out += capStr(m, s, c - '0').view();
          j++;
          continue;
        }
      }
      out += b[j];
    }
  });
}

Arr<Str>* reSplit(Regex re, Str s) {
  auto* r = Arr<Str>::make();
  if (s.n == 0) {
    Matcher m{*re.prog, s.view(), {}};
    if (!m.find(0)) r->push1(s);
    return r;
  }
  Matcher m{*re.prog, s.view(), {}};
  size_t p = 0, q = 0;
  while (q < s.n) {
    m.caps.clear();
    // a match starting at q (JavaScript's SplitMatcher tries each position)
    m.caps.assign(size_t(2 * (re.prog->groups + 1)), -1);
    size_t e = 0;
    bool hit = m.node(re.prog->root, q, [&](size_t x) {
      e = x;
      return true;
    });
    if (!hit || e == p || e > s.n) {
      q++;
      continue;
    }
    if (e == q && e == p) {
      q++;
      continue;
    }
    r->push1(Str(s.p + p, uint32_t(q - p)));
    for (int g = 1; g <= re.prog->groups; g++) r->push1(capStr(m, s, g));
    p = q = e;
  }
  r->push1(Str(s.p + p, uint32_t(s.n - p)));
  return r;
}

}  // namespace rif
