import Image from "next/image";
import { useEffect, useRef } from "react";

const mediaPath = "/images/soft-robot";
const photos = [
  { file: "mold-shells", caption: "Resin-Printed Molds", alt: "Clear upright shells with ribbed walls", crop: "50% 52%" },
  { file: "fiber-winding-closeup", caption: "Conventional Fiber Winding System", alt: "Winding machine guiding string around a silicone tube on a support rod", crop: "50% 53%" },
  { file: "silicone-demolding", caption: "Ecoflex 00-30 vs. 00-50", alt: "Hands peeling a clear sleeve off a silicone casting", crop: "50% 60%" },
  { file: "fiber-on-rod", caption: "Fiber Reinforcement Process", alt: "A gloved hand holds a fiber-wrapped tube on a rod", crop: "50% 77%" },
  { file: "molded-tube", caption: "Mold-Fabricated Silicone Actuator", alt: "A hand holds a pale ribbed silicone tube horizontally", crop: "50% 61%" },
  { file: "silicone-sample-pair", caption: "Molded vs. Wound Fiber Patterns", alt: "Clear and orange ribbed silicone samples laid side by side", crop: "50% 42%" },
  { file: "actuators-with-fittings", caption: "Mold-Based vs. Conventional Actuators", alt: "Two actuators with fittings attached at both ends", crop: "50% 67%" },
  { file: "actuator-prototypes", caption: "Modular Soft Robotic Assemblies", alt: "Assorted actuator builds with different shapes and fiber patterns", crop: "50% 55%" },
];

export function ProjectMediaGallery({ active }: { active: boolean }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!active) video.current?.pause();
  }, [active]);

  return (
    <section className="robot-chapter robot-gallery" aria-labelledby="robot-gallery-heading">
      <p className="robot-chapter-index"><span>07</span> / PROTOTYPING</p>
      <h2 id="robot-gallery-heading">From Concept to Physical Prototype</h2>
      <div className="robot-gallery-layout">
        <div className="robot-gallery-photos">
          {photos.map(({ file, caption, alt, crop }) => (
            <figure className="robot-media-card robot-photo-card" key={file}>
              <div className="robot-photo-frame">
                <Image src={`${mediaPath}/${file}.webp`} alt={alt} fill unoptimized style={{ objectPosition: crop }} />
              </div>
              <figcaption>{caption}</figcaption>
            </figure>
          ))}
        </div>
        <figure className="robot-media-card robot-video-card">
          <div className="robot-video-frame">
            <video
              ref={video}
              controls
              playsInline
              preload="none"
              poster={`${mediaPath}/actuation-poster.webp`}
              aria-labelledby="robot-video-caption"
            >
              <source src={`${mediaPath}/actuation-demo.mp4`} type="video/mp4" />
              <track kind="captions" src={`${mediaPath}/actuation-demo.en.vtt`} srcLang="en" label="English" />
            </video>
          </div>
          <figcaption id="robot-video-caption">Pneumatic Actuation Demo (Max. 10 PSI)</figcaption>
        </figure>
      </div>
    </section>
  );
}
