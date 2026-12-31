// Registry of all 16 core control showcase pages for shadcn-nsh Playground.
import { accordionPage } from "./accordion";
import { alertPage } from "./alert";
import { avatarBadgePage } from "./avatar-badge";
import { buttonPage } from "./button";
import { cardPage } from "./card";
import { commandPage } from "./command";
import { dataFeedbackPage } from "./data-feedback";
import { dialogPage } from "./dialog";
import { fieldPage } from "./field";
import { formControlsPage } from "./form-controls";
import { menusPage } from "./menus";
import { popoverTooltipPage } from "./popover-tooltip";
import { selectPage } from "./select";
import { separatorPage } from "./separator";
import { sheetDrawerPage } from "./sheet-drawer";
import { tabsPage } from "./tabs";
import type { ShowcasePage } from "./types";

export const pages: readonly ShowcasePage[] = [
  // Foundations
  separatorPage,
  cardPage,
  avatarBadgePage,
  // Actions
  buttonPage,
  commandPage,
  menusPage,
  // Forms
  fieldPage,
  formControlsPage,
  selectPage,
  // Overlays
  dialogPage,
  popoverTooltipPage,
  sheetDrawerPage,
  // Navigation & Data
  tabsPage,
  accordionPage,
  alertPage,
  dataFeedbackPage,
];
