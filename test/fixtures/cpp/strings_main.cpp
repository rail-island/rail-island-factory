// Runs the runtime's regular expressions and case mapping on each line of stdin
// (test/cppTranspile.test.ts): "op<TAB>body<TAB>flags<TAB>subject[<TAB>replacement]",
// one result line out per line in (upcase and downcase ignore body and flags).
// Arrays print as their items joined by 0x1f, null as the word null.
#include "rif/runtime.h"
#include <cstdio>
#include <deque>
#include <iostream>
#include <string>
#include <vector>

static std::deque<std::string> keep;  // rif::Str is a view: the texts outlive the run

static rif::Str str(const std::string& s) {
  keep.push_back(s);
  return rif::Str(keep.back().data(), uint32_t(keep.back().size()));
}

static std::string list(rif::Arr<rif::Str>* a) {
  if (!a) return "null";
  std::string out;
  for (uint32_t i = 0; i < a->n; i++) {
    if (i) out += '\x1f';
    out += a->d[i].str();
  }
  return out;
}

int main() {
  rif::BuildScope scope;
  std::string line;
  while (std::getline(std::cin, line)) {
    std::vector<std::string> f;
    size_t at = 0;
    for (;;) {
      size_t tab = line.find('\t', at);
      f.push_back(line.substr(at, tab == std::string::npos ? std::string::npos : tab - at));
      if (tab == std::string::npos) break;
      at = tab + 1;
    }
    const std::string& op = f[0];
    const bool global = f[2].find('g') != std::string::npos;
    rif::Regex re = rif::regexOf(str(f[1]), f[2].find('i') != std::string::npos, global);
    rif::Str s = str(f[3]);
    std::string out;
    if (op == "test") out = rif::reTest(re, s) ? "true" : "false";
    else if (op == "search") out = std::to_string(long(rif::reSearch(re, s)));
    else if (op == "match") out = list(rif::reMatch(re, s));
    else if (op == "split") out = list(rif::reSplit(re, s));
    else if (op == "replace") out = rif::reReplace(re, s, str(f[4]), global).str();
    else if (op == "upcase") out = rif::toUpperCase(s).str();
    else if (op == "downcase") out = rif::toLowerCase(s).str();
    else if (op == "chars") out = list(rif::chars(s));
    else if (op == "upper") {
      // the models' camel-casing callback: the first group upper-cased
      out = rif::reReplaceFn(re, s, global, rif::Fn<rif::Str(rif::Arr<rif::Str>*)>([](rif::Arr<rif::Str>* m) {
              std::string g = m->n > 1 ? m->d[1].str() : std::string();
              for (auto& c : g) c = char(c >= 'a' && c <= 'z' ? c - 32 : c);
              return str(g);
            })).str();
    }
    std::printf("%s\n", out.c_str());
  }
}
