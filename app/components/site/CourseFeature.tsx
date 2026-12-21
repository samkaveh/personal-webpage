import { asset } from "../../lib/asset";
import { ArrowUpRight } from "./Icons";

/** The Harbour is a static page outside the Next.js app, so plain links are used instead of <Link>. */
export const HARBOUR_URL = asset("/courses/kubernetes/index.html");

const tags = ["Kubernetes", "Helm", "Terraform", "Argo CD", "GitOps"];

export default function CourseFeature({ children }: { children?: React.ReactNode }) {
  return (
    <div className="talk-grid">
      <div className="video-frame" data-reveal>
        <a className="course-shot" href={HARBOUR_URL} aria-label="Open The Harbour">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset("/art/harbour.jpg")}
            width={1800}
            height={1012}
            alt="A small voxel harbour: piers are the nodes of a cluster, and the containers on them are pods."
          />
        </a>
        <div className="video-caption">
          <span>Piers are nodes · Containers are pods</span>
          <a href={HARBOUR_URL}>Play ↗</a>
        </div>
      </div>

      <div className="talk-copy" data-reveal>
        <h3 className="h3">
          The Harbour: <em>learn Kubernetes by running a small port.</em>
        </h3>
        <p>
          You type real commands into a simulated terminal, edit real files, and
          watch what the cluster does. When you make a mistake, you see the
          consequence, and it costs nothing.
        </p>
        {children}
        <div className="talk-meta">
          {tags.map((tag) => (
            <span className="tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>
        <div className="talk-links">
          <a className="btn-ink" href={HARBOUR_URL}>
            Start the course
            <ArrowUpRight />
          </a>
        </div>
      </div>
    </div>
  );
}
