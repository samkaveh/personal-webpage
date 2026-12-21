import type { Metadata } from "next";
import Link from "next/link";
import CourseFeature from "../components/site/CourseFeature";

export const metadata: Metadata = {
  alternates: { canonical: "/courses/" },
  title: "Courses",
  description:
    "Free, playable courses by Sam Kaveh. Learn Kubernetes, Helm, Terraform and Argo CD by running a small harbour in your browser.",
};

export default function Page() {
  return (
    <>
      <header className="page-head">
        <div className="shell page-head-inner">
          <div data-reveal>
            <span className="eyebrow eyebrow--pom">Free courses</span>
            <h1 className="page-title">
              Learn it <em>by playing.</em>
            </h1>
          </div>
          <p className="page-lede" data-reveal>
            Courses that you play instead of watch. They run in your browser,
            with <strong>no account and nothing to install.</strong>
          </p>
        </div>
      </header>

      <div className="shell">
        <section className="section" style={{ paddingTop: 0 }} id="kubernetes">
          <header className="section-head" data-reveal>
            <span className="section-index">01</span>
            <span className="eyebrow">Kubernetes</span>
            <span className="section-note">31 lessons · Optional extras</span>
          </header>

          <CourseFeature>
            <p>
              The main course goes from your first pod to a shop that you build
              with Terraform and run with Argo CD. There is also a Docker
              warm-up, advanced chapters on autoscaling, GPU nodes and Istio, and
              a night shift with random faults to repair.
            </p>
            <p>
              You should have used a terminal before and know what a web server
              is. Your progress is stored only in your browser.
            </p>
          </CourseFeature>
        </section>

        <div className="section-head" data-reveal>
          <span className="section-index">↳</span>
          <span className="eyebrow">
            <Link href="/blog/">Read a note instead</Link>
          </span>
        </div>
      </div>
    </>
  );
}
