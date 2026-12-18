// Prints the 64-bit pattern of rif::toNumber for each line of stdin (test/cppTranspile.test.ts).
#include "rif/runtime.h"
#include <cstdio>
#include <cstring>
#include <iostream>
#include <string>
int main() {
  std::string line;
  while (std::getline(std::cin, line)) {
    const double d = rif::toNumber(rif::Str(line.data(), uint32_t(line.size())));
    uint64_t b;
    std::memcpy(&b, &d, 8);
    std::printf("%016llx\n", (unsigned long long)b);
  }
}
