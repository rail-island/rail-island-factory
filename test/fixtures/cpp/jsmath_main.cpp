// rif::jsmath against V8 (test/cppTranspile.test.ts): reads lines "op hexbits" and
// prints the result's bits in hex, for asin, acos, exp, sin, cos, atan, atan2 and pow
// (the second operand of atan2 and pow follows as another hex word).
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <iostream>
#include <string>

#include "rif/jsmath.h"

namespace {
double fromBits(const std::string& h) {
  uint64_t u = std::stoull(h, nullptr, 16);
  double d;
  std::memcpy(&d, &u, 8);
  return d;
}
uint64_t bits(double d) {
  uint64_t u;
  std::memcpy(&u, &d, 8);
  return u;
}
}  // namespace

int main() {
  std::string op, a, b;
  while (std::cin >> op >> a) {
    double x = fromBits(a), r = 0;
    if (op == "asin") r = rif::jsmath::asin(x);
    else if (op == "acos") r = rif::jsmath::acos(x);
    else if (op == "exp") r = rif::jsmath::exp(x);
    else if (op == "sin") r = rif::jsmath::sin(x);
    else if (op == "cos") r = rif::jsmath::cos(x);
    else if (op == "atan") r = rif::jsmath::atan(x);
    else if (op == "atan2" || op == "pow") {
      std::cin >> b;
      r = op == "pow" ? rif::jsmath::pow(x, fromBits(b)) : rif::jsmath::atan2(x, fromBits(b));
    }
    std::printf("%016llx\n", static_cast<unsigned long long>(bits(r)));
  }
  return 0;
}
