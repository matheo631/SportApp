import { createBooleanPreference } from "./booleanPreference";

export const audioPreference = createBooleanPreference(
  "sportapp:audioEnabled",
  true,
);

export const vibrationPreference = createBooleanPreference(
  "sportapp:vibrationEnabled",
  false,
);

export const voicePreference = createBooleanPreference(
  "sportapp:voiceEnabled",
  false,
);
