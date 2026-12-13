import type { ComponentType } from "react";

import { GuilhermeCharacter } from "./GuilhermeCharacter";
import type { CharacterProps } from "./types";

/** Change this one line to swap the character model for every player. */
export const ActiveCharacter: ComponentType<CharacterProps> = GuilhermeCharacter;
export type { CharacterLook, CharacterProps } from "./types";
