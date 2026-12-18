// The runtime's out-of-line parts (runtime.h): numbers to and from strings as
// JavaScript converts them.
#include "rif/runtime.h"

#include <charconv>
#include <cstdio>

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

}  // namespace rif
