// The seam between the transpiled geometry core and its output (docs/guide/cpp-transpiler.md).
//
// In the factory, MeshBuilder (generator/meshBuilder.ts) extends MeshCore with a
// source-tree recorder and the GLB/JS writers. Here it is MeshCore as it stands
// plus `toModel`, which copies the triangle groups out of the build's arena. It is
// included by the generated translation unit after the transpiled classes, inside
// nothing: MeshCore and the struct types it names are complete here.
//
// Generated code; no hand edits in a consumer's copy (it is imported as it stands).
#pragma once

#include <type_traits>

#include "rif/model.h"

namespace rif::gen {

struct MeshBuilder : MeshCore {
  /** The triangles drawn so far, per material in first-drawn order, as plain vectors. */
  ModelOut toModel() {
    ModelOut out;
    if (!this->groups) return out;
    this->groups->each([&](const Str& name, auto* g) {
      MeshOut mesh;
      mesh.material.name = name.str();
      if (this->palette) {
        if (auto spec = rif::get(this->palette, name)) readMaterial(mesh.material, spec);
      }
      mesh.positions.assign(g->pos->d, g->pos->d + g->pos->n);
      mesh.normals.assign(g->nrm->d, g->nrm->d + g->nrm->n);
      if (g->col) {
        mesh.colors.assign(g->col->d, g->col->d + g->col->n);
        // `col` starts when the first coloured triangle is drawn: earlier triangles were filled with 1.
        mesh.colors.resize(mesh.positions.size(), 1.0f);
      }
      out.meshes.push_back(std::move(mesh));
    });
    return out;
  }

 private:
  template <class S>
  static void readMaterial(MaterialOut& m, S* s) {
    if constexpr (requires { s->color; }) m.color = s->color.str();
    if constexpr (requires { s->roughness.has; }) {
      if (s->roughness.has) m.roughness = s->roughness.v;
    } else if constexpr (requires { s->roughness + 0.0; }) {
      m.roughness = s->roughness;
    }
    if constexpr (requires { s->metallic.has; }) {
      if (s->metallic.has) m.metalness = s->metallic.v;
    }
    if constexpr (requires { s->doubleSided.has; }) {
      if (s->doubleSided.has) m.doubleSided = s->doubleSided.v;
    }
  }
};

}  // namespace rif::gen
