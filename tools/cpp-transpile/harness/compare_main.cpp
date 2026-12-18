// The C++ side of the transpiler's comparison (compare.ts): builds every job of a
// job list through rif::models::build and writes the meshes as compare.ts reads
// them, then times the whole list.
//
//   compare_main <jobs.txt> <out.bin> [rounds]
// With CPP_TRACE set, each job's line goes to stderr before it builds (to find a crash).
// jobs.txt: one job a line, "<id>\t<level 0-3>\t<name>=<value>;..."
// out.bin, per job: u32 status (0 built, 1 threw), then u32 mesh count and per mesh
// u32 name length, the name, u32 float count, positions, normals, u32 colour float
// count, colours (little-endian float32).
#include <chrono>
#include <cstdio>
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

#include "rif/model.h"

namespace {

struct Job {
  const rif::models::Design* design;
  rif::models::Level level;
  rif::models::Params params;
};

void put32(std::ofstream& o, uint32_t v) { o.write(reinterpret_cast<const char*>(&v), 4); }
void putFloats(std::ofstream& o, const std::vector<float>& v) {
  put32(o, uint32_t(v.size()));
  o.write(reinterpret_cast<const char*>(v.data()), std::streamsize(v.size() * 4));
}

}  // namespace

int main(int argc, char** argv) {
  if (argc < 3) {
    std::cerr << "usage: compare_main <jobs.txt> <out.bin> [rounds]\n";
    return 2;
  }
  const int rounds = argc > 3 ? std::atoi(argv[3]) : 1;
  std::ifstream in(argv[1]);
  std::vector<Job> jobs;
  for (std::string line; std::getline(in, line);) {
    if (line.empty()) continue;
    std::istringstream ls(line);
    std::string id, level, params;
    std::getline(ls, id, '\t');
    std::getline(ls, level, '\t');
    std::getline(ls, params);
    Job job{rif::models::findDesign(id), rif::models::Level(std::stoi(level)), {}};
    if (!job.design) {
      std::cerr << "unknown design " << id << "\n";
      return 2;
    }
    std::istringstream ps(params);
    for (std::string kv; std::getline(ps, kv, ';');) {
      auto eq = kv.find('=');
      if (eq != std::string::npos) job.params.emplace_back(kv.substr(0, eq), kv.substr(eq + 1));
    }
    jobs.push_back(std::move(job));
  }
  std::ofstream out(argv[2], std::ios::binary);
  const bool trace = std::getenv("CPP_TRACE") != nullptr;
  for (size_t j = 0; j < jobs.size(); j++) {
    const Job& job = jobs[j];
    if (trace) std::cerr << "job " << j << ": " << job.design->id << " level " << int(job.level) << "\n";
    try {
      const auto model = rif::models::build(*job.design, job.level, job.params);
      put32(out, 0);
      put32(out, uint32_t(model.meshes.size()));
      for (const auto& m : model.meshes) {
        put32(out, uint32_t(m.material.name.size()));
        out.write(m.material.name.data(), std::streamsize(m.material.name.size()));
        putFloats(out, m.positions);
        putFloats(out, m.normals);
        putFloats(out, m.colors);
      }
    } catch (const std::exception& e) {
      put32(out, 1);
      std::cerr << job.design->id << ": " << e.what() << "\n";
    }
  }
  out.close();
  if (rounds > 0) {
    size_t triangles = 0;
    const auto t0 = std::chrono::steady_clock::now();
    for (int r = 0; r < rounds; r++)
      for (const auto& job : jobs) triangles += rif::models::build(*job.design, job.level, job.params).triangles();
    const auto t1 = std::chrono::steady_clock::now();
    std::printf("{\"ms\": %.3f, \"rounds\": %d, \"triangles\": %zu}\n", std::chrono::duration<double, std::milli>(t1 - t0).count(), rounds, triangles);
  }
  return 0;
}
