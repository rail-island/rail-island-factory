// What a transpiled build hands its caller (docs/guide/cpp-transpiler.md): plain
// std containers, copied out of the build's arena before it is dropped, so nothing
// here depends on the runtime or on the generated code's types.
//
// A model is its materials in drawing order, each a flat-shaded triangle soup:
// positions and normals 9 floats a triangle (three corners), and, when any
// triangle of the material was drawn with corner colours, a linear RGB multiplier
// per corner (9 floats a triangle; white for the material's other triangles).
// Units are studs; the model stands at y = 0, as the JS model does.
//
// Generated code; no hand edits in a consumer's copy (it is imported as it stands).
#pragma once

#include <cstdint>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

namespace rif {

struct MaterialOut {
  std::string name;
  /** sRGB hex, "#rrggbb". */
  std::string color;
  double roughness = 1;
  double metalness = 0;
  bool doubleSided = false;
};

struct MeshOut {
  MaterialOut material;
  std::vector<float> positions;
  std::vector<float> normals;
  /** Empty when the material has no corner colours. */
  std::vector<float> colors;
  size_t triangles() const { return positions.size() / 9; }
};

struct ModelOut {
  std::vector<MeshOut> meshes;
  size_t triangles() const {
    size_t n = 0;
    for (const auto& m : meshes) n += m.triangles();
    return n;
  }
};

namespace models {

/** A design's levels of detail, as the factory names its builders. */
enum class Level : uint8_t { High = 0, Low = 1, Coarse = 2, Max = 3 };

struct ParamValue {
  const char* value;
  const char* title;
};

struct Param {
  const char* name;
  const char* title;
  const ParamValue* values;
  uint32_t valueCount;
  const char* defaultValue;
};

struct Design {
  /** The factory model id, e.g. "proc-tree-pine" (stored in the game's maps). */
  const char* id;
  const char* title;
  /** The game picker's category ("Rail vehicles", "Ships", "Trees"), or "" for none. */
  const char* category;
  const Param* params;
  uint32_t paramCount;
  /** Whether the design has a builder at each level (High and Low always do). */
  bool hasLevel[4];
};

using Params = std::vector<std::pair<std::string, std::string>>;

/** Every transpiled design, in the factory's catalog order. */
const Design* designs();
uint32_t designCount();
/** The design with this id, or null. */
const Design* findDesign(std::string_view id);

/**
 * Builds a design at a level for parameter values (absent ones take their
 * defaults). Thread-safe: each call has its own arena. Throws std::runtime_error
 * when the factory code throws (an unknown parameter value), or
 * std::invalid_argument for a level the design does not have.
 */
ModelOut build(const Design& design, Level level, const Params& params = {});

}  // namespace models
}  // namespace rif
