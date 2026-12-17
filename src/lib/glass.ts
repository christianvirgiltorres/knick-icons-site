import type { Icon } from "./manifest/schema";
import { searchIcons, tokenize } from "./search";

// Presentation order only. All artwork, titles and metadata come from the library.
export const glassFamilies = {
  "Essentials": "diamond home search heart star bookmark bell settings calendar clock",
  "App actions": "add subtract dismiss checkmark edit delete copy paste save saved",
  "Navigation": "arrow-left arrow-right arrow-up arrow-down chevron-left chevron-right chevron-up chevron-down first-page last-page",
  "Shortcuts": "arrow-undo arrow-redo arrow-clockwise arrow-counterclockwise arrow-sync open link share more more-circle",
  "Playback": "shuffle track-previous play track-next repeat pause rewind fast-forward replay stop-circle",
  "Sound & video": "headphones headset music-note-2 volume-on volume-off microphone microphone-off record play-circle queue",
  "Conversation": "message message-dots message-square messages send at-sign hash emoji emoji-laugh megaphone",
  "Mail & inbox": "mail mail-open mail-plus mail-check inbox inbox-download inbox-upload paperclip archive rss",
  "People & accounts": "person avatar people contact-card user-add user-remove user-check user-lock sign-in sign-out",
  "Privacy & access": "lock unlock lock-keyhole key passkey fingerprint eye eye-off shield shield-lock",
  "Status & alerts": "success-circle error-circle info-circle help-circle warning shield-check shield-alert shield-off bell-off notification-dot",
  "Forms & inputs": "checkbox checkbox-checked radio-button-empty radio-button toggle-left toggle-right slider rating options filter",
  "Views & layout": "grid layout-list dashboard table columns rows split-horizontal split-vertical carousel accordion",
  "Panels & windows": "sidebar-left sidebar-right panel-top panel-bottom window-browser window-stack window-popout full-screen-maximize full-screen-minimize breadcrumb",
  "Selection & movement": "mouse-pointer pointer-click cursor-move hand select lasso drag grip-horizontal grip-vertical resize-corner",
  "Canvas & design": "palette component cube eraser scissors feather focus zoom-in zoom-out image",
  "Text editing": "heading paragraph bold italic underline strikethrough blockquote cursor-text text-wrap markdown",
  "Lists & alignment": "align-left align-center align-right align-justify indent decrease-indent list numbered-list sort hamburger",
  "Documents": "file file-text file-image file-video file-code file-json file-pdf file-add file-check file-lock",
  "File management": "folder folder-open folder-add folder-check folder-lock folder-tree file-search file-download file-upload export",
  "Workspace": "briefcase clipboard notebook book book-open printer calendar-check calendar-range hourglass lightbulb",
  "Devices": "camera phone laptop monitor keyboard hard-drive usb chip memory circuit-board",
  "Network & transfer": "wifi wifi-off ethernet radio-tower globe cloud cloud-download cloud-upload download upload",
  "Code editor": "code code-block code-inline braces brackets slash backslash command terminal console-log",
  "Development": "function variable lambda regex binary breakpoint bug test-tube flask bot",
  "Source control & builds": "git-branch git-commit git-fork git-merge git-pull-request diff pipeline deployment webhook api",
  "Systems & storage": "server server-stack database database-check database-lock container network sitemap restore power",
  "Charts & metrics": "chart-bar chart-line chart-area chart-scatter chart-pie chart-donut trend-up trend-down activity speedometer",
  "Money & billing": "bank wallet money coins credit-card receipt percent calculator barcode qr-code",
  "Shopping & delivery": "cart shopping-bag tag scan scan-barcode package package-open package-check gift handshake",
  "Travel & places": "map pin pin-globe route building airplane scooter sailboat anchor gas",
  "Nature & weather": "earth weather-moon flash drop umbrella leaf windmill beach campfire parachute",
  "Everyday objects": "flashlight fan magnet glasses broom door bed food ice-cream bone",
  "Play & rewards": "rocket trophy reward premium target confetti balloon ghost puzzle-piece dumbbell",
  "Loading & progress": "timer loading loading-dots loading-spokes loading-pulse",
};

export function groupGlass(icons: Icon[], query: string, facet: string | null) {
  const matches = searchIcons(icons, query, facet);
  const terms = tokenize(query);
  const groups = new Map<string, Icon[]>();
  // An exact icon query such as "file" takes precedence over "File management".
  if (matches[0]?.name === terms.join("-")) return groups.set("Search results", matches);
  const byName = new Map(icons.map(icon => [icon.name, icon]));
  for (const [family, names] of Object.entries(glassFamilies)) {
    const members: Icon[] = [];
    for (const name of names.split(" ")) {
      const icon = byName.get(name);
      if (!icon) continue;
      byName.delete(name);
      if (!facet || icon.keywords.includes(facet)) members.push(icon);
    }
    if (members.length && terms.every(term => family.toLowerCase().includes(term))) groups.set(family, members);
  }
  // Keep new library additions discoverable until they receive a place in the grid.
  if (!terms.length) {
    const extra = matches.filter(icon => byName.has(icon.name));
    if (extra.length) groups.set("New icons", extra);
  } else {
    const included = new Set([...groups.values()].flat());
    const other = matches.filter(icon => !included.has(icon));
    if (other.length) groups.set(groups.size ? "Other matches" : "Search results", other);
  }
  return groups;
}
