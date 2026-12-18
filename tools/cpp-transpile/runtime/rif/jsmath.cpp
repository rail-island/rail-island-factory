// V8's Math functions (jsmath.h): fdlibm 5.3 as V8 carries it in
// src/base/ieee754.cc (V8 12.4, Node 22) - atan, pow, asin, acos, exp, the sin
// and cos kernels with e_rem_pio2's argument reduction, atan2 from FreeBSD's msun as V8 has it -
// and V8's Math.hypot. atan, pow and the kernels are the port rail-island-bgfx
// checked against Node (its src/core/Fdlibm.cpp). The original notice follows.
//
// ====================================================
// Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
//
// Developed at SunPro, a Sun Microsystems, Inc. business.
// Permission to use, copy, modify, and distribute this
// software is freely granted, provided that this notice
// is preserved.
// ====================================================
#include "rif/jsmath.h"

#include <cmath>
#include <cstdint>
#include <cstring>
#include <limits>

namespace rif::jsmath {
namespace {

// The 32-bit halves of a double, as fdlibm's EXTRACT_WORDS and friends.
inline int32_t highWord(double x) {
  uint64_t u;
  std::memcpy(&u, &x, 8);
  return int32_t(uint32_t(u >> 32));
}
inline uint32_t lowWord(double x) {
  uint64_t u;
  std::memcpy(&u, &x, 8);
  return uint32_t(u);
}
inline double fromWords(int32_t hi, uint32_t lo) {
  uint64_t u = (uint64_t(uint32_t(hi)) << 32) | uint64_t(lo);
  double d;
  std::memcpy(&d, &u, 8);
  return d;
}
inline void setLowWord(double& x, uint32_t lo) { x = fromWords(highWord(x), lo); }
inline void setHighWord(double& x, int32_t hi) { x = fromWords(hi, lowWord(x)); }

// ---------------------------------------------------------------------------
// atan

const double atanhi[] = {
    4.63647609000806093515e-01,  // atan(0.5)hi 0x3FDDAC67, 0x0561BB4F
    7.85398163397448278999e-01,  // atan(1.0)hi 0x3FE921FB, 0x54442D18
    9.82793723247329054082e-01,  // atan(1.5)hi 0x3FEF730B, 0xD281F69B
    1.57079632679489655800e+00,  // atan(inf)hi 0x3FF921FB, 0x54442D18
};
const double atanlo[] = {
    2.26987774529616870924e-17,  // atan(0.5)lo 0x3C7A2B7F, 0x222F65E2
    3.06161699786838301793e-17,  // atan(1.0)lo 0x3C81A626, 0x33145C07
    1.39033110312309984516e-17,  // atan(1.5)lo 0x3C700788, 0x7AF0CBBD
    6.12323399573676603587e-17,  // atan(inf)lo 0x3C91A626, 0x33145C07
};
const double aT[] = {
    3.33333333333329318027e-01,   // 0x3FD55555, 0x5555550D
    -1.99999999998764832476e-01,  // 0xBFC99999, 0x9998EBC4
    1.42857142725034663711e-01,   // 0x3FC24924, 0x920083FF
    -1.11111104054623557880e-01,  // 0xBFBC71C6, 0xFE231671
    9.09088713343650656196e-02,   // 0x3FB745CD, 0xC54C206E
    -7.69187620504482999495e-02,  // 0xBFB3B0F2, 0xAF749A6D
    6.66107313738753120669e-02,   // 0x3FB10D66, 0xA0D03D51
    -5.83357013379057348645e-02,  // 0xBFADDE2D, 0x52DEFD9A
    4.97687799461593236017e-02,   // 0x3FA97B4B, 0x24760DEB
    -3.65315727442169155270e-02,  // 0xBFA2B444, 0x2C6A6C2F
    1.62858201153657823623e-02,   // 0x3F90AD3A, 0xE322DA11
};

// ---------------------------------------------------------------------------
// pow

const double bp[] = {1.0, 1.5};
const double dp_h[] = {0.0, 5.84962487220764160156e-01};  // 0x3FE2B803, 0x40000000
const double dp_l[] = {0.0, 1.35003920212974897128e-08};  // 0x3E4CFDEB, 0x43CFD006
const double zero = 0.0;
const double one = 1.0;
const double two = 2.0;
const double two53 = 9007199254740992.0;  // 0x43400000, 0x00000000
const double huge = 1.0e300;
const double tiny = 1.0e-300;
// poly coefs for (3/2)*(log(x)-2s-2/3*s**3
const double L1 = 5.99999999999994648725e-01;   // 0x3FE33333, 0x33333303
const double L2 = 4.28571428578550184252e-01;   // 0x3FDB6DB6, 0xDB6FABFF
const double L3 = 3.33333329818377432918e-01;   // 0x3FD55555, 0x518F264D
const double L4 = 2.72728123808534006489e-01;   // 0x3FD17460, 0xA91D4101
const double L5 = 2.30660745775561754067e-01;   // 0x3FCD864A, 0x93C9DB65
const double L6 = 2.06975017800338417784e-01;   // 0x3FCA7E28, 0x4A454EEF
const double P1 = 1.66666666666666019037e-01;   // 0x3FC55555, 0x5555553E
const double P2 = -2.77777777770155933842e-03;  // 0xBF66C16C, 0x16BEBD93
const double P3 = 6.61375632143793436117e-05;   // 0x3F11566A, 0xAF25DE2C
const double P4 = -1.65339022054652515390e-06;  // 0xBEBBBD41, 0xC5D26BF1
const double P5 = 4.13813679705723846039e-08;   // 0x3E663769, 0x72BEA4D0
const double lg2 = 6.93147180559945286227e-01;  // 0x3FE62E42, 0xFEFA39EF
const double lg2_h = 6.93147182464599609375e-01;   // 0x3FE62E43, 0x00000000
const double lg2_l = -1.90465429995776804525e-09;  // 0xBE205C61, 0x0CA86C39
const double ovt = 8.0085662595372944372e-0017;    // -(1024-log2(ovfl+.5ulp))
const double cp = 9.61796693925975554329e-01;      // 0x3FEEC709, 0xDC3A03FD =2/(3ln2)
const double cp_h = 9.61796700954437255859e-01;    // 0x3FEEC709, 0xE0000000 =(float)cp
const double cp_l = -7.02846165095275826516e-09;   // 0xBE3E2FE0, 0x145B01F5 =tail of cp_h
const double ivln2 = 1.44269504088896338700e+00;   // 0x3FF71547, 0x652B82FE =1/ln2
const double ivln2_h = 1.44269502162933349609e+00;  // 0x3FF71547, 0x60000000 =24b 1/ln2
const double ivln2_l = 1.92596299112661746887e-08;  // 0x3E54AE0B, 0xF85DDF44 =1/ln2 tail

// ---------------------------------------------------------------------------
// sin / cos kernels

const double half = 5.00000000000000000000e-01;
const double S1 = -1.66666666666666324348e-01;  // 0xBFC55555, 0x55555549
const double S2 = 8.33333333332248946124e-03;   // 0x3F811111, 0x1110F8A6
const double S3 = -1.98412698298579493134e-04;  // 0xBF2A01A0, 0x19C161D5
const double S4 = 2.75573137070700676789e-06;   // 0x3EC71DE3, 0x57B1FE7D
const double S5 = -2.50507602534068634195e-08;  // 0xBE5AE5E6, 0x8A2B9CEB
const double S6 = 1.58969099521155010221e-10;   // 0x3DE5D93A, 0x5ACFD57C
const double C1 = 4.16666666666666019037e-02;   // 0x3FA55555, 0x5555554C
const double C2 = -1.38888888888741095749e-03;  // 0xBF56C16C, 0x16C15177
const double C3 = 2.48015872894767294178e-05;   // 0x3EFA01A0, 0x19CB1590
const double C4 = -2.75573143513906633035e-07;  // 0xBE927E4F, 0x809C52AD
const double C5 = 2.08757232129817482790e-09;   // 0x3E21EE9E, 0xBDB4B1C4
const double C6 = -1.13596475577881948265e-11;  // 0xBDA8FAE9, 0xBE8838D4

double kernelSin(double x, double y, int iy) {
  int32_t ix = highWord(x) & 0x7fffffff;
  if (ix < 0x3e400000) {  // |x| < 2**-27
    if (int(x) == 0) return x;
  }
  double z = x * x;
  double v = z * x;
  double r = S2 + z * (S3 + z * (S4 + z * (S5 + z * S6)));
  if (iy == 0) return x + v * (S1 + z * r);
  return x - ((z * (half * y - v * r) - y) - v * S1);
}

double kernelCos(double x, double y) {
  int32_t ix = highWord(x) & 0x7fffffff;
  if (ix < 0x3e400000) {  // |x| < 2**-27
    if (int(x) == 0) return one;
  }
  double z = x * x;
  double r = z * (C1 + z * (C2 + z * (C3 + z * (C4 + z * (C5 + z * C6)))));
  if (ix < 0x3FD33333) return one - (0.5 * z - (z * r - x * y));  // |x| < 0.3
  double qx;
  if (ix > 0x3fe90000) {  // x > 0.78125
    qx = 0.28125;
  } else {
    qx = fromWords(ix - 0x00200000, 0);  // x/4
  }
  double hz = 0.5 * z - qx;
  double a = one - qx;
  return a - (hz - (z * r - x * y));
}

}  // namespace

double atan(double x) {
  double w, s1, s2, z;
  int32_t ix, hx, id;
  hx = highWord(x);
  ix = hx & 0x7fffffff;
  if (ix >= 0x44100000) {  // |x| >= 2^66
    uint32_t low = lowWord(x);
    if (ix > 0x7ff00000 || (ix == 0x7ff00000 && low != 0)) return x + x;  // NaN
    if (hx > 0) return atanhi[3] + atanlo[3];
    return -atanhi[3] - atanlo[3];
  }
  if (ix < 0x3fdc0000) {  // |x| < 0.4375
    if (ix < 0x3e200000) {  // |x| < 2^-29
      if (huge + x > one) return x;
    }
    id = -1;
  } else {
    x = std::fabs(x);
    if (ix < 0x3ff30000) {  // |x| < 1.1875
      if (ix < 0x3fe60000) {  // 7/16 <= |x| < 11/16
        id = 0;
        x = (2.0 * x - one) / (2.0 + x);
      } else {  // 11/16 <= |x| < 19/16
        id = 1;
        x = (x - one) / (x + one);
      }
    } else {
      if (ix < 0x40038000) {  // |x| < 2.4375
        id = 2;
        x = (x - 1.5) / (one + 1.5 * x);
      } else {  // 2.4375 <= |x| < 2^66
        id = 3;
        x = -1.0 / x;
      }
    }
  }
  z = x * x;
  w = z * z;
  s1 = z * (aT[0] + w * (aT[2] + w * (aT[4] + w * (aT[6] + w * (aT[8] + w * aT[10])))));
  s2 = w * (aT[1] + w * (aT[3] + w * (aT[5] + w * (aT[7] + w * aT[9]))));
  if (id < 0) return x - x * (s1 + s2);
  z = atanhi[id] - ((x * (s1 + s2) - atanlo[id]) - x);
  return (hx < 0) ? -z : z;
}

double pow(double x, double y) {
  double z, ax, z_h, z_l, p_h, p_l;
  double y1, t1, t2, r, s, t, u, v, w;
  int32_t i, j, k, yisint, n;
  int32_t hx, hy, ix, iy;
  uint32_t lx, ly;

  hx = highWord(x);
  lx = lowWord(x);
  // x == 1: 1**y = 1 (even if y is NaN). V8 answers NaN for 1**NaN, as below.
  hy = highWord(y);
  ly = lowWord(y);
  iy = hy & 0x7fffffff;
  ix = hx & 0x7fffffff;
  if (std::isnan(y)) return std::numeric_limits<double>::quiet_NaN();
  if (hx == 0x3ff00000 && lx == 0) return x;

  // y == zero: x**0 = 1
  if ((iy | int32_t(ly)) == 0) return one;

  // +-NaN return x+y
  if (ix > 0x7ff00000 || ((ix == 0x7ff00000) && (lx != 0)) || iy > 0x7ff00000 || ((iy == 0x7ff00000) && (ly != 0))) return x + y;

  // determine if y is an odd int when x < 0
  yisint = 0;
  if (hx < 0) {
    if (iy >= 0x43400000) {
      yisint = 2;
    } else if (iy >= 0x3ff00000) {
      k = (iy >> 20) - 0x3ff;
      if (k > 20) {
        j = int32_t(ly >> (52 - k));
        if ((uint32_t(j) << (52 - k)) == ly) yisint = 2 - (j & 1);
      } else if (ly == 0) {
        j = iy >> (20 - k);
        if ((j << (20 - k)) == iy) yisint = 2 - (j & 1);
      }
    }
  }

  // special value of y
  if (ly == 0) {
    if (iy == 0x7ff00000) {  // y is +-inf
      if (((ix - 0x3ff00000) | int32_t(lx)) == 0) return std::numeric_limits<double>::quiet_NaN();  // V8: +-1**+-inf is NaN
      if (ix >= 0x3ff00000) return (hy >= 0) ? y : zero;
      return (hy < 0) ? -y : zero;
    }
    if (iy == 0x3ff00000) {  // y is +-1
      if (hy < 0) return one / x;
      return x;
    }
    if (hy == 0x40000000) return x * x;  // y is 2
    if (hy == 0x3fe00000) {  // y is 0.5
      if (hx >= 0) return std::sqrt(x);
    }
  }

  ax = std::fabs(x);
  // special value of x
  if (lx == 0) {
    if (ix == 0x7ff00000 || ix == 0 || ix == 0x3ff00000) {
      z = ax;
      if (hy < 0) z = one / z;
      if (hx < 0) {
        if (((ix - 0x3ff00000) | yisint) == 0) {
          z = (z - z) / (z - z);  // (-1)**non-int is NaN
        } else if (yisint == 1) {
          z = -z;
        }
      }
      return z;
    }
  }

  // (x<0)**(non-int) is NaN
  if ((((uint32_t(hx) >> 31) - 1) | uint32_t(yisint)) == 0) return (x - x) / (x - x);

  // |y| is huge
  if (iy > 0x41e00000) {  // if |y| > 2**31
    if (iy > 0x43f00000) {  // if |y| > 2**64, must o/uflow
      if (ix <= 0x3fefffff) return (hy < 0) ? huge * huge : tiny * tiny;
      if (ix >= 0x3ff00000) return (hy > 0) ? huge * huge : tiny * tiny;
    }
    if (ix < 0x3fefffff) return (hy < 0) ? huge * huge : tiny * tiny;
    if (ix > 0x3ff00000) return (hy > 0) ? huge * huge : tiny * tiny;
    t = ax - one;
    w = (t * t) * (0.5 - t * (0.3333333333333333333333 - t * 0.25));
    u = ivln2_h * t;
    v = t * ivln2_l - w * ivln2;
    t1 = u + v;
    setLowWord(t1, 0);
    t2 = v - (t1 - u);
  } else {
    double ss, s2, s_h, s_l, t_h, t_l;
    n = 0;
    // take care subnormal number
    if (ix < 0x00100000) {
      ax *= two53;
      n -= 53;
      ix = highWord(ax);
    }
    n += ((ix) >> 20) - 0x3ff;
    j = ix & 0x000fffff;
    // determine interval
    ix = j | 0x3ff00000;
    if (j <= 0x3988E) {
      k = 0;  // |x|<sqrt(3/2)
    } else if (j < 0xBB67A) {
      k = 1;  // |x|<sqrt(3)
    } else {
      k = 0;
      n += 1;
      ix -= 0x00100000;
    }
    setHighWord(ax, ix);

    // compute ss = s_h+s_l = (x-1)/(x+1) or (x-1.5)/(x+1.5)
    u = ax - bp[k];
    v = one / (ax + bp[k]);
    ss = u * v;
    s_h = ss;
    setLowWord(s_h, 0);
    // t_h=ax+bp[k] High
    t_h = zero;
    setHighWord(t_h, ((ix >> 1) | 0x20000000) + 0x00080000 + (k << 18));
    t_l = ax - (t_h - bp[k]);
    s_l = v * ((u - s_h * t_h) - s_h * t_l);
    // compute log(ax)
    s2 = ss * ss;
    r = s2 * s2 * (L1 + s2 * (L2 + s2 * (L3 + s2 * (L4 + s2 * (L5 + s2 * L6)))));
    r += s_l * (s_h + ss);
    s2 = s_h * s_h;
    t_h = 3.0 + s2 + r;
    setLowWord(t_h, 0);
    t_l = r - ((t_h - 3.0) - s2);
    // u+v = ss*(1+...)
    u = s_h * t_h;
    v = s_l * t_h + t_l * ss;
    // 2/(3log2)*(ss+...)
    p_h = u + v;
    setLowWord(p_h, 0);
    p_l = v - (p_h - u);
    z_h = cp_h * p_h;
    z_l = cp_l * p_h + p_l * cp + dp_l[k];
    // log2(ax) = (ss+..)*2/(3*log2) = n + dp_h + z_h + z_l
    t = double(n);
    t1 = (((z_h + z_l) + dp_h[k]) + t);
    setLowWord(t1, 0);
    t2 = z_l - (((t1 - t) - dp_h[k]) - z_h);
  }

  s = one;  // sign of result
  if ((((uint32_t(hx) >> 31) - 1) | uint32_t(yisint - 1)) == 0) s = -one;  // (-ve)**(odd int)

  // split up y into y1+y2 and compute (y1+y2)*(t1+t2)
  y1 = y;
  setLowWord(y1, 0);
  p_l = (y - y1) * t1 + y * t2;
  p_h = y1 * t1;
  z = p_l + p_h;
  j = highWord(z);
  i = int32_t(lowWord(z));
  if (j >= 0x40900000) {  // z >= 1024
    if (((j - 0x40900000) | i) != 0) return s * huge * huge;
    if (p_l + ovt > z - p_h) return s * huge * huge;
  } else if ((j & 0x7fffffff) >= 0x4090cc00) {  // z <= -1075
    if (int32_t(uint32_t(j) - 0xc090cc00u) != 0 || i != 0) return s * tiny * tiny;
    if (p_l <= z - p_h) return s * tiny * tiny;
  }
  // compute 2**(p_h+p_l)
  i = j & 0x7fffffff;
  k = (i >> 20) - 0x3ff;
  n = 0;
  if (i > 0x3fe00000) {  // if |z| > 0.5, set n = [z+0.5]
    n = j + (0x00100000 >> (k + 1));
    k = ((n & 0x7fffffff) >> 20) - 0x3ff;
    t = zero;
    setHighWord(t, n & ~(0x000fffff >> k));
    n = ((n & 0x000fffff) | 0x00100000) >> (20 - k);
    if (j < 0) n = -n;
    p_h -= t;
  }
  t = p_l + p_h;
  setLowWord(t, 0);
  u = t * lg2_h;
  v = (p_l - (t - p_h)) * lg2 + t * lg2_l;
  z = u + v;
  w = v - (z - u);
  t = z * z;
  t1 = z - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
  // V8 groups this line differently from fdlibm's (z*t1)/(t1-two)-(w+z*w); the
  // web edition's values come from V8's grouping, so it is kept.
  r = (z * t1) / ((t1 - two) - (w + z * w));
  z = one - (r - z);
  j = highWord(z);
  j += int32_t(uint32_t(n) << 20);
  if ((j >> 20) <= 0) {
    z = std::scalbn(z, n);  // subnormal output
  } else {
    setHighWord(z, j);
  }
  return s * z;
}

namespace {

const double invpio2 = 6.36619772367581382433e-01;  // 0x3FE45F30, 0x6DC9C883
const double pio2_1 = 1.57079632673412561417e+00;   // 0x3FF921FB, 0x54400000
const double pio2_1t = 6.07710050650619224932e-11;  // 0x3DD0B461, 0x1A626331
const double pio2_2 = 6.07710050630396597660e-11;   // 0x3DD0B461, 0x1A600000
const double pio2_2t = 2.02226624879595063154e-21;  // 0x3BA3198A, 0x2E037073
const double pio2_3 = 2.02226624871116645580e-21;   // 0x3BA3198A, 0x2E000000
const double pio2_3t = 8.47842766036889956997e-32;  // 0x397B839A, 0x252049C1
const int32_t npio2_hw[] = {
    0x3FF921FB, 0x400921FB, 0x4012D97C, 0x401921FB, 0x401F6A7A, 0x4022D97C, 0x4025FDBB, 0x402921FB,
    0x402C463A, 0x402F6A7A, 0x4031475C, 0x4032D97C, 0x40346B9C, 0x4035FDBB, 0x40378FDB, 0x403921FB,
    0x403AB41B, 0x403C463A, 0x403DD85A, 0x403F6A7A, 0x40407E4C, 0x4041475C, 0x4042106C, 0x4042D97C,
    0x4043A28C, 0x40446B9C, 0x404534AC, 0x4045FDBB, 0x4046C6CB, 0x40478FDB, 0x404858EB, 0x404921FB,
};

// e_rem_pio2.c: x reduced to y[0] + y[1] in [-pi/4, pi/4], returning the quadrant
// count. Arguments beyond 2^19 * pi/2 (far outside any model) take the platform's
// reduction instead of fdlibm's __kernel_rem_pio2.
int32_t remPio2(double x, double* y, bool* large) {
  double z, w, t, r, fn;
  int32_t i, j, n, ix, hx;
  *large = false;
  hx = highWord(x);
  ix = hx & 0x7fffffff;
  if (ix <= 0x3fe921fb) {
    y[0] = x;
    y[1] = 0;
    return 0;
  }
  if (ix < 0x4002d97c) {  // |x| < 3pi/4
    if (hx > 0) {
      z = x - pio2_1;
      if (ix != 0x3ff921fb) {
        y[0] = z - pio2_1t;
        y[1] = (z - y[0]) - pio2_1t;
      } else {
        z -= pio2_2;
        y[0] = z - pio2_2t;
        y[1] = (z - y[0]) - pio2_2t;
      }
      return 1;
    }
    z = x + pio2_1;
    if (ix != 0x3ff921fb) {
      y[0] = z + pio2_1t;
      y[1] = (z - y[0]) + pio2_1t;
    } else {
      z += pio2_2;
      y[0] = z + pio2_2t;
      y[1] = (z - y[0]) + pio2_2t;
    }
    return -1;
  }
  if (ix <= 0x413921fb) {  // |x| ~<= 2^19*(pi/2), medium size
    t = std::fabs(x);
    n = int32_t(t * invpio2 + half);
    fn = double(n);
    r = t - fn * pio2_1;
    w = fn * pio2_1t;
    if (n < 32 && ix != npio2_hw[n - 1]) {
      y[0] = r - w;
    } else {
      j = ix >> 20;
      y[0] = r - w;
      i = j - ((highWord(y[0]) >> 20) & 0x7ff);
      if (i > 16) {  // 2nd iteration needed, good to 118
        t = r;
        w = fn * pio2_2;
        r = t - w;
        w = fn * pio2_2t - ((t - r) - w);
        y[0] = r - w;
        i = j - ((highWord(y[0]) >> 20) & 0x7ff);
        if (i > 49) {  // 3rd iteration needed, 151 bits acc
          t = r;
          w = fn * pio2_3;
          r = t - w;
          w = fn * pio2_3t - ((t - r) - w);
          y[0] = r - w;
        }
      }
    }
    y[1] = (r - y[0]) - w;
    if (hx < 0) {
      y[0] = -y[0];
      y[1] = -y[1];
      return -n;
    }
    return n;
  }
  *large = true;
  return 0;
}

const double pi_o_4 = 7.8539816339744827900E-01;  // 0x3FE921FB, 0x54442D18
const double pi_o_2 = 1.5707963267948965580E+00;  // 0x3FF921FB, 0x54442D18
const double pi = 3.1415926535897931160E+00;      // 0x400921FB, 0x54442D18
const double pi_lo = 1.2246467991473531772E-16;   // 0x3CA1A626, 0x33145C07

}  // namespace

double sin(double x) {
  int32_t ix = highWord(x) & 0x7fffffff;
  if (ix <= 0x3fe921fb) return kernelSin(x, 0.0, 0);
  if (ix >= 0x7ff00000) return x - x;
  double y[2];
  bool large;
  int32_t n = remPio2(x, y, &large);
  if (large) return std::sin(x);
  switch (n & 3) {
    case 0: return kernelSin(y[0], y[1], 1);
    case 1: return kernelCos(y[0], y[1]);
    case 2: return -kernelSin(y[0], y[1], 1);
    default: return -kernelCos(y[0], y[1]);
  }
}

double cos(double x) {
  int32_t ix = highWord(x) & 0x7fffffff;
  if (ix <= 0x3fe921fb) return kernelCos(x, 0.0);
  if (ix >= 0x7ff00000) return x - x;
  double y[2];
  bool large;
  int32_t n = remPio2(x, y, &large);
  if (large) return std::cos(x);
  switch (n & 3) {
    case 0: return kernelCos(y[0], y[1]);
    case 1: return -kernelSin(y[0], y[1], 1);
    case 2: return -kernelCos(y[0], y[1]);
    default: return kernelSin(y[0], y[1], 1);
  }
}

double tan(double x) {
  // not yet V8's kernel_tan: the platform's, never reached by a transpiled design so far
  return std::tan(x);
}

double atan2(double y, double x) {
  double z;
  int32_t k, m, hx, hy, ix, iy;
  uint32_t lx, ly;
  const double tiny = 1.0e-300;
  hx = highWord(x);
  ix = hx & 0x7fffffff;
  lx = lowWord(x);
  hy = highWord(y);
  iy = hy & 0x7fffffff;
  ly = lowWord(y);
  if ((uint32_t(ix) | ((lx | (0u - lx)) >> 31)) > 0x7ff00000u || (uint32_t(iy) | ((ly | (0u - ly)) >> 31)) > 0x7ff00000u) return x + y;  // NaN
  if (((hx - 0x3ff00000) | int32_t(lx)) == 0) return atan(y);  // x = 1.0
  m = ((hy >> 31) & 1) | ((hx >> 30) & 2);  // 2*sign(x)+sign(y)
  if ((iy | int32_t(ly)) == 0) {  // y = 0
    switch (m) {
      case 0:
      case 1: return y;
      case 2: return pi + tiny;
      default: return -pi - tiny;
    }
  }
  if ((ix | int32_t(lx)) == 0) return (hy < 0) ? -pi_o_2 - tiny : pi_o_2 + tiny;  // x = 0
  if (ix == 0x7ff00000) {  // x is INF
    if (iy == 0x7ff00000) {
      switch (m) {
        case 0: return pi_o_4 + tiny;
        case 1: return -pi_o_4 - tiny;
        case 2: return 3.0 * pi_o_4 + tiny;
        default: return -3.0 * pi_o_4 - tiny;
      }
    }
    switch (m) {
      case 0: return zero;
      case 1: return -zero;
      case 2: return pi + tiny;
      default: return -pi - tiny;
    }
  }
  if (iy == 0x7ff00000) return (hy < 0) ? -pi_o_2 - tiny : pi_o_2 + tiny;  // y is INF
  k = (iy - ix) >> 20;
  if (k > 60) {  // |y/x| > 2**60
    z = pi_o_2 + 0.5 * pi_lo;
    m &= 1;
  } else if (hx < 0 && k < -60) {
    z = 0.0;  // 0 > |y|/x > -2**-60
  } else {
    z = atan(std::fabs(y / x));
  }
  switch (m) {
    case 0: return z;
    case 1: return -z;
    case 2: return pi - (z - pi_lo);
    default: return (z - pi_lo) - pi;
  }
}

double hypotN(const double* v, uint32_t n) {
  double max = 0;
  bool nan = false;
  for (uint32_t i = 0; i < n; i++) {
    double a = std::fabs(v[i]);
    if (std::isinf(a)) return std::numeric_limits<double>::infinity();
    if (std::isnan(a)) nan = true;
    else if (a > max) max = a;
  }
  if (nan) return std::numeric_limits<double>::quiet_NaN();
  if (max == 0) return 0;
  double sum = 0;
  double compensation = 0;
  for (uint32_t i = 0; i < n; i++) {
    double x = std::fabs(v[i]) / max;
    double summand = x * x - compensation;
    double preliminary = sum + summand;
    compensation = (preliminary - sum) - summand;
    sum = preliminary;
  }
  return std::sqrt(sum) * max;
}

// ---------------------------------------------------------------------------
// asin, acos (e_asin.c, e_acos.c) and exp (FreeBSD's e_exp.c, with V8's exact exp(1))

namespace {

const double pio2Hi = 1.57079632679489655800e+00;  // 0x3FF921FB, 0x54442D18
const double pio2Lo = 6.12323399573676603587e-17;  // 0x3C91A626, 0x33145C07
const double pio4Hi = 7.85398163397448278999e-01;  // 0x3FE921FB, 0x54442D18
const double pS0 = 1.66666666666666657415e-01;     // 0x3FC55555, 0x55555555
const double pS1 = -3.25565818622400915405e-01;    // 0xBFD4D612, 0x03EB6F7D
const double pS2 = 2.01212532134862925881e-01;     // 0x3FC9C155, 0x0E884455
const double pS3 = -4.00555345006794114027e-02;    // 0xBFA48228, 0xB5688F3B
const double pS4 = 7.91534994289814532176e-04;     // 0x3F49EFE0, 0x7501B288
const double pS5 = 3.47933107596021167570e-05;     // 0x3F023DE1, 0x0DFDF709
const double qS1 = -2.40339491173441421878e+00;    // 0xC0033A27, 0x1C8A2D4B
const double qS2 = 2.02094576023350569471e+00;     // 0x40002AE5, 0x9C598AC8
const double qS3 = -6.88283971605453293030e-01;    // 0xBFE6066C, 0x1B8D0159
const double qS4 = 7.70381505559019352791e-02;     // 0x3FB3B8C5, 0xB12E9282

inline double asinP(double t) { return t * (pS0 + t * (pS1 + t * (pS2 + t * (pS3 + t * (pS4 + t * pS5))))); }
inline double asinQ(double t) { return 1.0 + t * (qS1 + t * (qS2 + t * (qS3 + t * qS4))); }

}  // namespace

double asin(double x) {
  const double huge = 1.000e+300;
  double t = 0.0, w, p, q, c, r, s;
  int32_t hx = highWord(x);
  int32_t ix = hx & 0x7fffffff;
  if (ix >= 0x3ff00000) {  // |x| >= 1
    if (((ix - 0x3ff00000) | int32_t(lowWord(x))) == 0) return x * pio2Hi + x * pio2Lo;  // asin(+-1) = +-pi/2
    return (x - x) / (x - x);  // asin(|x| > 1) is NaN
  } else if (ix < 0x3fe00000) {  // |x| < 0.5
    if (ix < 0x3e400000) {       // |x| < 2**-27
      if (huge + x > 1.0) return x;
    } else {
      t = x * x;
    }
    p = asinP(t);
    q = asinQ(t);
    w = p / q;
    return x + x * w;
  }
  // 1 > |x| >= 0.5
  w = 1.0 - std::fabs(x);
  t = w * 0.5;
  p = asinP(t);
  q = asinQ(t);
  s = std::sqrt(t);
  if (ix >= 0x3FEF3333) {  // |x| > 0.975
    w = p / q;
    t = pio2Hi - (2.0 * (s + s * w) - pio2Lo);
  } else {
    w = s;
    setLowWord(w, 0);
    c = (t - w * w) / (s + w);
    r = p / q;
    p = 2.0 * s * r - (pio2Lo - 2.0 * c);
    q = pio4Hi - 2.0 * w;
    t = pio4Hi - (p - q);
  }
  return hx > 0 ? t : -t;
}

double acos(double x) {
  const double pi = 3.14159265358979311600e+00;  // 0x400921FB, 0x54442D18
  double z, p, q, r, w, s, c, df;
  int32_t hx = highWord(x);
  int32_t ix = hx & 0x7fffffff;
  if (ix >= 0x3ff00000) {  // |x| >= 1
    if (((ix - 0x3ff00000) | int32_t(lowWord(x))) == 0) {  // |x| == 1
      if (hx > 0) return 0.0;               // acos(1) = 0
      return pi + 2.0 * pio2Lo;             // acos(-1) = pi
    }
    return (x - x) / (x - x);  // acos(|x| > 1) is NaN
  }
  if (ix < 0x3fe00000) {                                // |x| < 0.5
    if (ix <= 0x3c600000) return pio2Hi + pio2Lo;      // |x| < 2**-57
    z = x * x;
    p = asinP(z);
    q = asinQ(z);
    r = p / q;
    return pio2Hi - (x - (pio2Lo - x * r));
  } else if (hx < 0) {  // x < -0.5
    z = (1.0 + x) * 0.5;
    p = asinP(z);
    q = asinQ(z);
    s = std::sqrt(z);
    r = p / q;
    w = r * s - pio2Lo;
    return pi - 2.0 * (s + w);
  } else {  // x > 0.5
    z = (1.0 - x) * 0.5;
    s = std::sqrt(z);
    df = s;
    setLowWord(df, 0);
    c = (z - df * df) / (s + df);
    p = asinP(z);
    q = asinQ(z);
    r = p / q;
    w = r * s + c;
    return 2.0 * (df + w);
  }
}

double exp(double x) {
  const double halF[2] = {0.5, -0.5};
  const double oThreshold = 7.09782712893383973096e+02;   // 0x40862E42, 0xFEFA39EF
  const double uThreshold = -7.45133219101941108420e+02;  // 0xc0874910, 0xD52D3051
  const double ln2HI[2] = {6.93147180369123816490e-01, -6.93147180369123816490e-01};  // 0x3fe62e42, 0xfee00000
  const double ln2LO[2] = {1.90821492927058770002e-10, -1.90821492927058770002e-10};  // 0x3dea39ef, 0x35793c76
  const double invln2 = 1.44269504088896338700e+00;  // 0x3ff71547, 0x652b82fe
  const double P1 = 1.66666666666666019037e-01;      // 0x3FC55555, 0x5555553E
  const double P2 = -2.77777777770155933842e-03;     // 0xBF66C16C, 0x16BEBD93
  const double P3 = 6.61375632143793436117e-05;      // 0x3F11566A, 0xAF25DE2C
  const double P4 = -1.65339022054652515390e-06;     // 0xBEBBBD41, 0xC5D26BF1
  const double P5 = 4.13813679705723846039e-08;      // 0x3E663769, 0x72BEA4D0
  const double E = 2.718281828459045;                // 0x4005bf0a, 0x8b145769
  const double huge = 1.0e+300;
  const double twom1000 = 9.33263618503218878990e-302;  // 2**-1000
  const double two1023 = 8.988465674311579539e307;      // 2**1023

  double y, hi = 0.0, lo = 0.0, c, t, twopk;
  int32_t k = 0;
  uint32_t hx = uint32_t(highWord(x));
  int32_t xsb = int32_t((hx >> 31) & 1);  // sign bit of x
  hx &= 0x7fffffff;                        // high word of |x|

  // non-finite argument, overflow, underflow
  if (hx >= 0x40862E42) {  // |x| >= 709.78...
    if (hx >= 0x7ff00000) {
      if (((hx & 0xfffff) | lowWord(x)) != 0) return x + x;  // NaN
      return xsb == 0 ? x : 0.0;                            // exp(+-inf) = {inf, 0}
    }
    if (x > oThreshold) return huge * huge;
    if (x < uThreshold) return twom1000 * twom1000;
  }

  // argument reduction
  if (hx > 0x3fd62e42) {    // |x| > 0.5 ln2
    if (hx < 0x3FF0A2B2) {  // and |x| < 1.5 ln2
      if (x == 1.0) return E;  // V8 special-cases exp(1)
      hi = x - ln2HI[xsb];
      lo = ln2LO[xsb];
      k = 1 - xsb - xsb;
    } else {
      k = static_cast<int32_t>(invln2 * x + halF[xsb]);
      t = k;
      hi = x - t * ln2HI[0];  // t * ln2HI is exact here
      lo = t * ln2LO[0];
    }
    x = hi - lo;
  } else if (hx < 0x3e300000) {  // |x| < 2**-28
    if (huge + x > 1.0) return 1.0 + x;
  } else {
    k = 0;
  }

  // x is now in primary range
  t = x * x;
  if (k >= -1021) twopk = fromWords(0x3ff00000 + (k << 20), 0);
  else twopk = fromWords(0x3ff00000 + ((k + 1000) << 20), 0);
  c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
  if (k == 0) return 1.0 - ((x * c) / (c - 2.0) - x);
  y = 1.0 - ((lo - (x * c) / (2.0 - c)) - hi);
  if (k >= -1021) {
    if (k == 1024) return y * 2.0 * two1023;
    return y * twopk;
  }
  return y * twopk * twom1000;
}

}  // namespace rif::jsmath
