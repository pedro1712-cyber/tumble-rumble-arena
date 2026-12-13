// The contract every playable character model follows. To swap in another
// model (for example a rigged GLB of the official character), write a
// component with these props, map `pose.current.anim` to its animation clips,
// and register it in ./index.ts. Feet at y = 0, facing +Z, about 1.7 m tall.
import type { RefObject } from "react";

import type { CharacterPose } from "../../runtime";

export type CharacterLook = { hoodie: string; pants: string };

export type CharacterProps = {
  pose: RefObject<CharacterPose>;
  look: CharacterLook;
};
