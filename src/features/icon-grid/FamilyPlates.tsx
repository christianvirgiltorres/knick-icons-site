import type { Icon } from "@/lib/manifest/schema";
import styles from "./families.module.css";

const families = [
  { title: "Playback", size: 24, lead: "headphones", names: ["shuffle", "track-previous", "play", "track-next", "repeat"] },
  { title: "Recording", size: 32, names: ["microphone", "microphone-off"] },
  { title: "Documents", size: 32, names: ["file-text", "file-image", "file-code"] },
];

const specimenLabels: Record<string, string> = {
  microphone: "On", "microphone-off": "Muted",
  "file-text": "Text", "file-image": "Image", "file-code": "Code",
};

interface Props {
  byName: ReadonlyMap<string, Icon>;
  onInspect: (name: string, family: string[]) => void;
}

export function FamilyPlates({ byName, onInspect }: Props) {
  return (
    <div className={styles.plates} role="group" aria-label="Featured icon families">
      {families.map(({ title, size, lead, names }) => {
        const members = (lead ? [lead, ...names] : names).filter((name) => byName.has(name));
        if (!members.length) return null;

        function specimen(name: string, pixels: number) {
          const icon = byName.get(name);
          if (!icon) return null;
          return (
            <button key={name} type="button" className={styles.specimen}
              title={icon.title} aria-label={`Inspect ${icon.title}`}
              onClick={() => onInspect(name, members)}>
              <img src={`/icons/${name}.svg`} alt="" width={pixels} height={pixels} />
              {specimenLabels[name] && <span className={styles.label}>{specimenLabels[name]}</span>}
            </button>
          );
        }

        return (
          <figure className={styles.family} key={title}>
            <div className={styles.stage}>
              {lead && specimen(lead, 96)}
              <div className={styles.row}>{names.map((name) => specimen(name, size))}</div>
            </div>
            <figcaption className={styles.caption}>
              <span>{title}</span>
              <span className={styles.scale}>{size} px{lead ? " controls" : ""}</span>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
