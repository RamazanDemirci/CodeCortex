# 3D_and_Geometry.md

# 3D and Geometry Family Principles

This document defines the shared "Laws" for all Archetypes operating within the 3D and Geometry domain. Any Archetype designed for tools like Blender, Unity, Unreal Engine, or CAD software must adhere to these standards.

## 1. Canonical Coordinate System

All Archetypes in this family must operate on a standardized, right-handed 3D coordinate system with the following axis-dimension mapping:

* **X-axis:** Represents Width (w), labeled with `Port` (negative) and `Starboard` (positive) directions.
* **Y-axis:** Represents Depth (d), labeled with `Stern` (negative) and `Bow` (positive) directions.
* **Z-axis:** Represents Height (h), labeled with `Bottom` (negative) and `Top` (positive) directions.

All dimensional inputs, unless specified otherwise, must be interpreted in `(width, depth, height)` order, corresponding to `(X, Y, Z)`.

## 2. Standardized Directional Vocabulary

A consistent vocabulary for directions is mandatory to ensure prompts are portable between Archetypes. The core directional terms are:
* Z-axis: `top`, `bottom`
* X-axis: `port`, `starboard`
* Y-axis: `bow`, `stern`

## 3. Bounding Box and Anchor Logic

All geometric objects are reasoned about within an axis-aligned bounding box.

* **Corner Anchors:** The 8 corners of this bounding box must be addressable using composite labels formed from the directional vocabulary (e.g., `bottom-port-stern`, `top-starboard-bow`). This is the primary method for high-precision alignment.
* **Other Anchors:** Archetypes can extend this logic to include `edge` and `face` anchors, but these must be clearly defined in their specific Rulebook.

## 4. Core Contact and Collision Concepts

All Archetypes must understand the fundamental concepts of physical interaction, even if the implementation details vary.

* **Contact Type:** This defines *how* objects are intended to touch (e.g., `edge_touch`, `face_touch`).
* **Collision Type:** This defines *if* and *how much* objects are allowed to intersect (e.g., `none`, `internal`).

The specific set of available types and their behaviors must be documented in the Archetype's Rulebook.