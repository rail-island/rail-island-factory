// JavaScript's Math functions as V8 computes them (docs/guide/cpp-transpiler.md).
//
// The platform libm rounds the last bit of sin, cos, atan, atan2, pow, asin, acos
// and exp differently from V8 in a few per cent of calls; V8 uses ports of Sun's fdlibm
// (src/base/ieee754.cc), and Math.hypot is V8's own normalised Kahan sum. The same
// algorithms here make a transpiled build bit-identical to its JS model on every
// platform. Pure double arithmetic: compile without FMA contraction or fast-math.
#pragma once

#include <cstdint>

namespace rif::jsmath {

double sin(double x);
double cos(double x);
double tan(double x);
double atan(double x);
double atan2(double y, double x);
double pow(double x, double y);
double asin(double x);
double acos(double x);
double exp(double x);
/** Math.hypot of n values (V8: normalised by the largest, Kahan-summed). */
double hypotN(const double* v, uint32_t n);
inline double hypot(double a, double b) {
  const double v[2] = {a, b};
  return hypotN(v, 2);
}
inline double hypot(double a, double b, double c) {
  const double v[3] = {a, b, c};
  return hypotN(v, 3);
}
inline double hypot(double a, double b, double c, double d) {
  const double v[4] = {a, b, c, d};
  return hypotN(v, 4);
}

}  // namespace rif::jsmath
