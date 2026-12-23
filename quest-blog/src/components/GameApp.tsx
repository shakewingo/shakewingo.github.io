"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Play, X } from "lucide-react";

import HomePostList from "@/components/HomePostList";
import PixelCover from "@/components/PixelCover";
import Planet, { usePlanetTurn } from "@/components/Planet";
import SideSwitch, { type Side } from "@/components/SideSwitch";
import SiteFrame, { outbound } from "@/components/SiteFrame";
import { courtArt, wikiArt } from "@/lib/pixel-art";
import type { Lang } from "@/lib/post-format";
import type { PostListing } from "@/lib/posts";

const videoUrl = "https://www.youtube.com/watch?v=ww071PvcVqk&t=28s";

const experience = [
  {
    years: "2021 – 2025",
    place: "Zoom",
    role: "Machine Learning Engineer, Hangzhou",
    text: "Built time series anomaly detection across 80+ services and 500+ monitors, alongside work on root cause analysis and agent workflows.",
  },
  {
    years: "2019 – 2021",
    place: "BluWave-ai",
    role: "Data Scientist, Ottawa",
    text: "Turned wind, solar, and energy demand data into forecasts for real-world energy decisions.",
  },
  {
    years: "2018 – 2019",
    place: "Carleton University, CQADS",
    role: "Research Associate, Ottawa",
    text: "Applied data science to forecasting, computer vision, and recommendation systems.",
  },
  {
    years: "2016 – 2018",
    place: "TD Bank Group",
    role: "BI & Reporting Analyst II, Ottawa",
    text: "Made reporting more useful, and reduced reporting time by over 30% through automation.",
  },
];

const education = [
  {
    years: "Sep 2021 – Apr 2026",
    place: "Georgia Tech",
    degree: "M.S. Computer Science",
  },
  {
    years: "Jan 2014 – Dec 2015",
    place: "Carleton University",
    degree: "M.S. Probability & Statistics",
  },
];

export default function GameApp({
  listings,
  wikiSize,
}: {
  listings: Record<Lang, PostListing>;
  wikiSize: { notes: number; relationships: number };
}) {
  const router = useRouter();
  const [turn, startTurn] = usePlanetTurn(0);
  const [side, setSide] = useState<Side>("day");

  return (
    <SiteFrame side={side}>
      <main id="main">
        <div className="hero shell">
          <div>
            <p className="hero-hello">Welcome to my little planet</p>
            <h1>
              Hi, I’m
              <br />
              <b>
                Ying Yao.<span aria-hidden="true">_</span>
              </b>
            </h1>
            <p className="hero-text">
              An AI / ML engineer with a curious mind. Exploring AI, building
              things, and connecting the dots along the way.
            </p>
            <div className="hero-actions">
              <a className="button" href="#quests">
                Read the Quest Log
              </a>
              <a className="text-link" href="#inventory">
                See the Inventory
              </a>
            </div>
            <p className="meta hero-place">Hangzhou, China</p>
          </div>
          <div className="scene">
            <Planet turn={turn} />
            <SideSwitch
              side={side}
              onTurn={(next, href) => {
                setSide(next);
                startTurn(1, () => router.push(href));
              }}
            />
          </div>
        </div>

        <section
          id="quests"
          className="section section-first shell"
          aria-labelledby="journal-title"
        >
          <HomePostList listings={listings} />
        </section>

        <section
          id="about"
          className="section shell"
          aria-labelledby="about-title"
        >
          <div className="section-head">
            <h2 id="about-title">
              About<i>.</i>
            </h2>
          </div>
          <div className="about-intro">
            <p className="about-lead">
              From patterns in data to systems that learn.
            </p>
            <div className="second">
              <p>
                My path has taken me from mathematics and statistics to energy
                forecasting and production ML. At Zoom, I helped build anomaly
                detection and root cause analysis systems.
              </p>
              <p>
                These days, I’m exploring AI agents, memory, and reinforcement
                learning, and keeping notes as I go.
              </p>
            </div>
          </div>
          <div className="group">
            <h3>Experience</h3>
            {experience.map((job) => (
              <div className="row row-job" key={job.place}>
                <p className="meta">{job.years}</p>
                <div>
                  <h4>{job.place}</h4>
                  <p>{job.role}</p>
                </div>
                <p className="second">{job.text}</p>
              </div>
            ))}
          </div>
          <div className="group">
            <h3>Research and education</h3>
            <div className="row">
              <p className="meta">
                Research
                <br />
                Apr 2026
              </p>
              <div>
                <h4>
                  Reinforcement learning meets sustainable land use in the Lake
                  Malawi Basin
                </h4>
                <a
                  className="text-link"
                  href="https://arxiv.org/abs/2604.03768"
                  {...outbound}
                >
                  Read on arXiv
                </a>
              </div>
            </div>
            {education.map((school) => (
              <div className="row" key={school.place}>
                <p className="meta">
                  Education
                  <br />
                  {school.years}
                </p>
                <div>
                  <h4>{school.place}</h4>
                  <p className="second">{school.degree}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          id="inventory"
          className="section shell"
          aria-labelledby="inventory-title"
        >
          <div className="section-head">
            <h2 id="inventory-title">
              Inventory<i>.</i>
            </h2>
          </div>
          <div className="projects">
            <article>
              <RallyVideo />
              <h3>Rally</h3>
              <p className="project-lead">Your tennis game, remembered.</p>
              <p className="second">
                Training notes and video become a lasting memory of your game.
                Rally connects patterns across sessions and builds a personal
                briefing for the next time you step on court.
              </p>
              <p className="meta">
                Solo project for the Qwen Cloud Hackathon, MemoryAgent track.
              </p>
              <div className="project-links">
                <a
                  className="text-link"
                  href="https://github.com/shakewingo/Rally"
                  {...outbound}
                >
                  View on GitHub
                </a>
                <a className="text-link" href={videoUrl} {...outbound}>
                  Watch on YouTube
                </a>
              </div>
            </article>
            <article>
              <Link
                className="project-cover"
                href="/garden/"
                aria-label="Open LLM-Wiki"
              >
                <PixelCover art={wikiArt} />
              </Link>
              <h3>LLM-Wiki</h3>
              <p className="project-lead">My AI learning notes, connected.</p>
              <p className="second">
                Notes from Algorithm, Engineering, ML Course, and Alisa’s LLM
                notebook. Explore their connections and read the notes.
              </p>
              <p className="meta">
                {wikiSize.notes} notes and {wikiSize.relationships}{" "}
                relationships.
              </p>
              <div className="project-links">
                <Link className="text-link" href="/garden/">
                  Open LLM-Wiki
                </Link>
              </div>
            </article>
          </div>
        </section>
      </main>
    </SiteFrame>
  );
}

/** The court cover; choosing it loads the YouTube player in its place. */
function RallyVideo() {
  const [isOpen, setIsOpen] = useState(false);
  const cover = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const wasOpened = useRef(false);
  useEffect(() => {
    if (isOpen) {
      wasOpened.current = true;
      close.current?.focus({ preventScroll: true });
    } else if (wasOpened.current) {
      cover.current?.focus({ preventScroll: true });
    }
  }, [isOpen]);

  if (!isOpen) {
    return (
      <button
        ref={cover}
        type="button"
        className="project-cover"
        onClick={() => setIsOpen(true)}
      >
        <PixelCover art={courtArt} />
        <span className="cover-label">
          <Play size={16} fill="currentColor" aria-hidden="true" /> Play the
          intro
        </span>
      </button>
    );
  }
  return (
    <div
      className="project-video"
      onKeyDown={(event) => {
        if (event.key === "Escape") setIsOpen(false);
      }}
    >
      <iframe
        src="https://www.youtube-nocookie.com/embed/ww071PvcVqk?start=28&autoplay=1"
        title="Rally intro: your memory-first AI tennis coach"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
      <button
        ref={close}
        type="button"
        onClick={() => setIsOpen(false)}
        aria-label="Close the video"
      >
        <X size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
