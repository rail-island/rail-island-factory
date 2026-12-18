// The frozen-container guard (test/cppTranspile.test.ts): a Map or an array module
// initialization made, written during a build, throws; written at load time, or a
// container the build made, does not. Prints one word per case; then a -0 key's sign.
#include <cmath>
#include <cstdio>
#include <stdexcept>

#include "rif/runtime.h"

namespace {

template <class F>
const char* outcome(F f) {
  try {
    f();
    return "ok";
  } catch (const std::logic_error&) {
    return "frozen";
  }
}

}  // namespace

int main() {
  rif::Table<double, double>* memo = nullptr;
  rif::Arr<double>* list = nullptr;
  {
    rif::ArenaScope load(rif::permanentArena());
    memo = rif::Table<double, double>::make();
    list = rif::Arr<double>::make();
    std::printf("%s\n", outcome([&] { memo->set(1, 1); }));                 // ok: at load
    std::printf("%s\n", outcome([&] { for (int i = 0; i < 9; i++) list->push1(i); }));  // ok: at load
  }
  rif::BuildScope build;
  std::printf("%s\n", outcome([&] { memo->set(2, 2); }));                   // frozen
  std::printf("%s\n", outcome([&] { memo->set(1, 3); }));                   // frozen: overwrite
  std::printf("%s\n", outcome([&] { memo->remove(1); }));                   // frozen
  std::printf("%s\n", outcome([&] { rif::clear(memo); }));                  // frozen
  std::printf("%s\n", outcome([&] { for (int i = 0; i < 99; i++) list->push1(i); }));  // frozen: grows
  std::printf("%s\n", outcome([&] { (void)memo->get(1); }));                // ok: a read
  auto* mine = rif::Table<double, double>::make();
  auto* arr = rif::Arr<double>::make();
  std::printf("%s\n", outcome([&] { mine->set(1, 1); for (int i = 0; i < 99; i++) arr->push1(i); }));  // ok: the build's own
  // a -0 key is stored as +0, as JavaScript's Map and Set do (`[...new Set([0, -0])]` is [0])
  auto* zeros = rif::Table<double, rif::Unit>::make();
  zeros->set(-0.0, rif::Unit{});
  zeros->set(0.0, rif::Unit{});
  std::printf("%s %g\n", std::signbit(zeros->e[0].key) ? "minus0" : "plus0", zeros->size());
  return 0;
}
