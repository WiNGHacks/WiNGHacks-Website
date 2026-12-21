import opening from "../pictures/community/opening.webp";
import presidents from "../pictures/community/presidents.webp";
import purpleTeam from "../pictures/community/purpleTeam.webp";
import bingo from "../pictures/community/bingo.webp";
import hackers from "../pictures/community/hackers.webp";
import group from "../pictures/community/group.webp";
import gameIcon from "../pictures/meadow/track-game.webp";
import designIcon from "../pictures/meadow/track-design.webp";
import wingIcon from "../pictures/meadow/track-wing.webp";
import firstIcon from "../pictures/meadow/track-first.webp";
import React, { useState, useEffect, useRef } from "react";
import { useSession } from '../auth/SessionProvider';
import { MemberList } from "../data/MemberList";
import airplaneVideo from "../pictures/meadow/airplane-loop.mp4";
import airplanePoster from "../pictures/meadow/airplane-poster.webp";
import heroWindow from "../pictures/meadow/hero-watercolor-window.webp";
import photo from "../pictures/2024_Gallery/Hackers2.webp";
import community from "../pictures/2024_Gallery/Organizers_Group.webp";
import workshop from "../pictures/2024_Gallery/React_Workshop_Cami.webp";
import "./MeadowHome.css";
import BloomProfile from "./BloomProfile";
import gator from "../pictures/meadow/gator.webp";
import gatorTalking from "../pictures/meadow/gator-talking.webp";
import watercolorFlowerPot from "../pictures/meadow/watercolor-flower-pot.webp";
import watercolorShovel from "../pictures/meadow/watercolor-shovel.webp";
import aboutFlowerSeedling from "../pictures/meadow/about-flower-seedling.webp";
import aboutFlowerBloom from "../pictures/meadow/about-flower-bloom.webp";
import MoonlitMeadow from "./MoonlitMeadow";

const email = "mailto:uf.winghacks@gmail.com";
const gatorMessages = [
  "You don’t have to know everything to start. Take the first little step.",
  "Your first idea doesn’t have to be your final idea. Try it and see where it grows.",
  "A small project that helps one person is still worth building.",
  "Stuck on a bug? Take a breath, stretch, and ask a fellow hacker.",
  "You bring something to your team that nobody else does.",
  "Make something playful. Learning can be part of the fun.",
  "You’re allowed to be a beginner. Everyone starts somewhere.",
  "Share your idea before it feels perfect. Someone might help it bloom.",
  "One working button is a start. Build the next bit from there.",
  "Rest is part of the process. Your ideas will be here when you get back.",
  "Look around: your next teammate might be one hello away.",
  "Be proud of what you learned, even if the demo has a few quirks.",
];
const tracks = [
  [
    "First Flight",
    "This track is open to beginner hackers who are new to programming or just starting their hacking journey. Build your first project, explore a new tool, and learn alongside your team. Bring your curiosity and take your first flight.",
    firstIcon,
    "Pip the Sprout",
  ],
  [
    "WiNG Track",
    "Create something that supports women, gender minorities, and communities that deserve to be heard. Think about everyday barriers, access to resources, or ways to connect people. Start with a real need and build with care.",
    wingIcon,
    "Flora Flutterwing",
  ],
  [
    "Best UI/UX",
    "Design an experience that feels clear, welcoming, and easy to use. Bring together thoughtful visuals, accessible interactions, and a journey that helps people accomplish something. Show how your design makes life a little easier.",
    designIcon,
    "Belle the Bellflower",
  ],
  [
    "Game Track",
    "Turn an imaginative idea into something people can play. Create a puzzle, tell an interactive story, or invent a whole new world. Experiment with playful mechanics and give your players a reason to try one more time.",
    gameIcon,
    "Mochi the Mushroom",
  ],
];
const faqs = [
  [
    "What exactly is a hackathon?",
    "Think of it as an invention marathon with friends. Build a project, learn in workshops, meet mentors, and share what you made. You can bring an idea or discover one here.",
  ],
  [
    "I’m a beginner. Is this for me?",
    "Absolutely. WiNGHacks was created to make getting started feel welcoming. Our workshops, mentors, and fellow hackers can help you turn curiosity into your first project.",
  ],
  [
    "Who can participate?",
    "WiNGHacks uplifts women, nonbinary, and gender-nonconforming students in technology. The previous edition welcomed UF and Santa Fe College students aged 18 and older. Eligibility for the next edition will be announced with applications.",
  ],
  [
    "How much does it cost?",
    "Completely free to attend! We have meals provided during the event but unfortuantely no transportation reimbursement. More details will be confirmed when applications open.",
  ],
  [
    "Do I need a team?",
    "You can come solo! We allow teams of 1–4 and offered a team formation social. We’ll share the next edition’s team guidelines with registration.",
  ],
  [
    "What should I bring?",
    "A laptop, charger, and your curiosity are a good start. The confirmed packing list, check-in requirements, and venue details will be shared before the event.",
  ],
  [
    "What about accessibility and dietary needs?",
    "Contact uf.winghacks@gmail.com to discuss access, dietary, or other participation needs with the organizers before attending.",
  ],
  [
    "When and where is the next WiNGHacks?",
    "The next edition’s dates, venue, application timeline, and detailed schedule are coming soon. Follow @winghacks on Instagram for announcements.",
  ],
];

function Flower({ active, member }) {
  const portraitRef = useRef(null);
  const [portraitVisible, setPortraitVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setPortraitVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(portraitRef.current);
    return () => observer.disconnect();
  }, []);
  const portraitClipId = `flower-portrait-${member.id}`;
  const flowerVariant = Number(member.id) || 0;
  const petalCount = 5;
  const petalOffset = (flowerVariant % 4) * 11;
  const leafPath =
    flowerVariant % 2 === 0
      ? "M67 143 Q25 141 32 116 Q61 118 67 143 M66 165 Q101 162 108 139 Q78 136 66 165"
      : "M66 165 Q24 164 31 140 Q61 140 66 165 M67 143 Q104 139 108 116 Q78 115 67 143";
  return (
    <svg
      ref={portraitRef}
      viewBox="0 0 140 190"
      aria-hidden="true"
      className={`garden-flower ${active ? "is-bloomed" : ""}`}
    >
      <defs>
        <clipPath id={portraitClipId}>
          <circle cx="70" cy="70" r="26" />
        </clipPath>
      </defs>
      <path className="stem" d="M70 180 Q60 125 70 70" />
      <path className="leaf" d={leafPath} />
      <g className="petals">
        {Array.from({ length: petalCount }, (_, i) => (
          <ellipse
            key={i}
            cx="70"
            cy="42"
            rx="24"
            ry="27"
            transform={`rotate(${petalOffset + i * (360 / petalCount)} 70 70)`}
          />
        ))}
      </g>
      <image
        className="flower-portrait-image"
        href={portraitVisible ? member.profile_pic : undefined}
        x="44"
        y="44"
        width="52"
        height="52"
        preserveAspectRatio="xMidYMid slice"
        clipPath={`url(#${portraitClipId})`}
      />
    </svg>
  );
}

export default function MeadowHome() {
  const { isSignedIn } = useSession();
  const sceneRef = useRef(null);
  const videoRef = useRef(null);
  const aboutFlowerRef = useRef(null);
  const [aboutBloomed, setAboutBloomed] = useState(false);
  useEffect(() => {
    const flower = aboutFlowerRef.current;
    if (!flower) return;
    let bloomTimer;
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(bloomTimer);
        if (entry.isIntersecting && entry.intersectionRatio >= 0.85) {
          bloomTimer = window.setTimeout(() => setAboutBloomed(true), 650);
        } else {
          if (!entry.isIntersecting) setAboutBloomed(false);
        }
      },
      { threshold: [0, 0.85], rootMargin: "-90px 0px -40px 0px" },
    );
    observer.observe(flower);
    return () => {
      window.clearTimeout(bloomTimer);
      observer.disconnect();
    };
  }, []);
  const [videoFailed, setVideoFailed] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(preference.matches);
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoFailed) return;
    let disposed = false;
    const updatePlayback = (visible) => {
      if (motionPaused || reduceMotion || !visible || document.hidden) {
        video.pause();
      } else {
        video.play().catch((error) => {
          if (!disposed && error.name !== "AbortError") setMotionPaused(true);
        });
      }
    };
    let visible = true;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updatePlayback(visible);
    });
    observer.observe(video);
    const onVisibility = () => updatePlayback(visible);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      video.pause();
    };
  }, [motionPaused, reduceMotion, videoFailed]);
  const [menu, setMenu] = useState(false);
  const headerRef = useRef(null);
  const menuToggleRef = useRef(null);
  useEffect(() => {
    if (!menu) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setMenu(false);
        menuToggleRef.current?.focus();
      }
    };
    const closeOutside = (event) => {
      if (!headerRef.current?.contains(event.target)) setMenu(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOutside);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOutside);
    };
  }, [menu]);
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [bloomOrigin, setBloomOrigin] = useState({
    x: 0,
    y: 0,
    color: "#eeb6bc",
  });
  const flowerTrigger = useRef(null);
  const openBloom = (id, target, color) => {
    const rect = target.getBoundingClientRect();
    flowerTrigger.current = target;
    setBloomOrigin({
      x: rect.left + rect.width / 2 - window.innerWidth / 2,
      y: rect.top + rect.height * 0.35 - window.innerHeight / 2,
      color,
    });
    setSelected(id);
  };
  const closeBloom = () => {
    setSelected(null);
    flowerTrigger.current?.focus({ preventScroll: true });
  };
  const [day, setDay] = useState(0);
  const [greeting, setGreeting] = useState(-1);
  const [gatorSpeaking, setGatorSpeaking] = useState(false);
  useEffect(() => {
    if (greeting < 0) return;
    const timer = setTimeout(() => setGatorSpeaking(false), 3000);
    return () => clearTimeout(timer);
  }, [greeting]);
  const member = MemberList.find((m) => m.id === selected);
  const groups = ["All", ...new Set(MemberList.map((m) => m.committee_name))];
  const members = MemberList.filter(
    (m) => filter === "All" || m.committee_name === filter,
  );
  const days = [
    [
      "Hacker check-in",
      "Sponsor fair",
      "Team formation",
      "Opening ceremony",
      "Hacking begins",
      "Dinner",
      "Workshop",
      "Workshop",
      "Social",
    ],
    [
      "Breakfast",
      "Workshop",
      "Social",
      "Workshop",
      "Lunch",
      "Social",
      "Workshop",
      "Social",
      "Workshop",
      "Dinner",
    ],
    [
      "Hacking ends",
      "Project submissions due",
      "Project expo and judging",
      "Lunch",
      "Sponsor info session",
      "Refreshments",
      "Closing ceremony",
    ],
  ];
  return (
    <div
      id="page-top"
      ref={sceneRef}
      className={`meadow-site playful-meadow ${motionPaused || reduceMotion ? "motion-paused" : ""}`}
    >
      <button
        className="motion-toggle"
        onClick={() => setMotionPaused(!motionPaused)}
        aria-pressed={motionPaused || reduceMotion}
        disabled={reduceMotion}
      >
        {reduceMotion
          ? "Motion reduced"
          : motionPaused
            ? "✿ Play motion"
            : "Ⅱ Pause motion"}
      </button>
      <a className="meadow-skip" href="#main">
        Skip to content
      </a>
      <header
        ref={headerRef}
        className="meadow-header"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setMenu(false);
        }}
      >
        <button
          ref={menuToggleRef}
          className="menu-toggle"
          onClick={() => setMenu(!menu)}
          aria-expanded={menu}
          aria-controls="meadow-nav"
          aria-label={menu ? "Close navigation menu" : "Open navigation menu"}
        >
          <span className="menu-icon" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>
        <a
          href="#page-top"
          className="meadow-wordmark"
          aria-label="WiNGHacks home"
          onClick={() => setMenu(false)}
        >
          WiNGHacks
          <span className="wordmark-dot" aria-hidden="true">
            ✿
          </span>
        </a>
        <nav
          id="meadow-nav"
          className={menu ? "open" : ""}
          aria-label="Main navigation"
        >
          {[
            ["About", "about"],
            ["Tracks", "experience"],
            ["Schedule", "schedule"],
            ["Sponsors", "sponsors"],
            ["Our team", "team"],
            ["FAQ", "faq"],
          ].map(([label, id]) => (
            <a key={id} href={`#${id}`} onClick={() => setMenu(false)}>
              {label}
            </a>
          ))}
          {isSignedIn ? <a href="/portal" className="nav-join" onClick={() => setMenu(false)}>Portal</a> : <><a href="/signup" className="nav-join" onClick={() => setMenu(false)}>
            Sign Up
          </a>
          <a href="/login" className="nav-join" onClick={() => setMenu(false)}>
            Sign In
          </a>
          </>}
        </nav>
      </header>
      <a
        id="mlh-trust-badge"
        className="meadow-mlh-badge"
        href="https://mlh.io/na?utm_source=na-hackathon&utm_medium=TrustBadge&utm_campaign=2026-season&utm_content=blue"
        target="_blank"
        rel="noreferrer noopener"
      >
        <img
          src="https://s3.amazonaws.com/logged-assets/trust-badge/2026/mlh-trust-badge-2026-blue.svg"
          alt="Major League Hacking 2026 Hackathon Season"
        />
      </a>
      <main id="main">
        <section className="meadow-hero" aria-labelledby="hero-title">
          <div className="hero-film" aria-hidden="true">
            <div className="hero-window-opening">
              {!reduceMotion && !videoFailed && (
                <video
                  ref={videoRef}
                  muted
                  loop
                  playsInline
                  preload="none"
                  poster={airplanePoster}
                  onError={() => setVideoFailed(true)}
                >
                  <source src={airplaneVideo} type="video/mp4" />
                </video>
              )}
            </div>
            <img
              className="hero-window-frame"
              src={heroWindow}
              alt=""
              width="1448"
              height="1086"
              draggable="false"
            />
          </div>
          <div className="hero-event">
            <p className="hero-school">University of Florida</p>
            <h1 id="hero-title" className="hero-title" aria-label="WiNGHacks">
              <span aria-hidden="true">
                {Array.from("WiNGHacks").map((letter, i) => (
                  <span
                    className="bouncy-letter"
                    key={i}
                    style={{ "--letter": i }}
                  >
                    {letter}
                  </span>
                ))}
              </span>
            </h1>
            <p className="hero-intro">
              <em>Let your next project</em>
              <br />Take Flight
            </p>
            <div className="hero-details" aria-label="Event details">
              <div className="hero-detail">
                <span>Date</span>
                {/* <strong>February 20–22, 2026</strong> */}
                <strong>TBD</strong>
              </div>
              <div className="hero-detail">
                <span>Location</span>
                <strong>Newell Hall — Gainesville, FL</strong>
              </div>
            </div>
            <div className="hero-actions">
              <a
                className="hero-button hero-button-primary"
                href={process.env.REACT_APP_APPLICATION_FORM || "/signup"}
              >
                Apply Now
                <span aria-hidden="true">→</span>
              </a>
              <a
                className="hero-button hero-button-secondary"
                href={`${email}?subject=WiNGHacks%20volunteering`}
              >
                Sign up to Volunteer
              </a>
            </div>
          </div>
        </section>
        <section id="about" className="meadow-section about-section">
          <h2 className="about-title">About</h2>
          <div className="about-art">
            <div
              ref={aboutFlowerRef}
              className={`about-bloom${aboutBloomed ? " is-bloomed" : ""}`}
              role="img"
              aria-label="A watercolor flower blooming — ideas grow here"
            >
              <img
                loading="lazy"
                decoding="async"
                className="about-bloom-stage about-bloom-base"
                src={aboutFlowerSeedling}
                alt=""
                aria-hidden="true"
              />
              <img
                loading="lazy"
                decoding="async"
                className="about-bloom-stage about-bloom-bud"
                src={aboutFlowerSeedling}
                alt=""
                aria-hidden="true"
              />
              <img
                loading="lazy"
                decoding="async"
                className="about-bloom-stage about-bloom-flower"
                src={aboutFlowerBloom}
                alt=""
                aria-hidden="true"
              />
              <span className="about-bloom-message">
                ideas
                <br />
                grow here
              </span>
            </div>
          </div>
          <div>
            <h2>
              Build boldly.
              <br />
              <em>Grow together.</em>
            </h2>
            <p>
              WiNGHacks is the University of Florida’s hackathon created to
              uplift{" "}
              <strong>
                women, nonbinary, and gender-nonconforming students
              </strong>{" "}
              in technology.
            </p>
            <p>
              Whether you’re writing your first line of code or chasing your
              next challenge, you can do it here. Meet industry collaborators,
              learn something unexpected, and build something you’re proud of.
            </p>
            <div className="about-facts">
              <div>
                <strong>How long</strong>
                <span>36 hours of building</span>
              </div>
              <div>
                <strong>Skill level</strong>
                <span>Any is welcome</span>
              </div>
              <div>
                <strong>Where</strong>
                <span>Newell Hall, Gainesville, FL</span>
              </div>
              <div>
                <strong>When</strong>
                <span>Date to be announced</span>
              </div>
            </div>
          </div>
        </section>
        <section id="experience" className="experience-section">
          <TrackCarousel paused={motionPaused || reduceMotion} />
        </section>
        <section id="schedule" className="meadow-section schedule-section">
          <header className="schedule-heading">
            <h2>Schedule</h2>
            <p><em>One weekend.</em> So many side quests.</p>
          </header>
          <div className="schedule-card">
            <div
              className="day-tabs"
              role="tablist"
              aria-label="Weekend overview"
            >
              {["Day 01", "Day 02", "Day 03"].map((label, i) => (
                <button
                  key={label}
                  role="tab"
                  id={`day-${i}`}
                  aria-selected={day === i}
                  aria-controls={`day-panel-${i}`}
                  onClick={() => setDay(i)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                      e.preventDefault();
                      const next = (day + (e.key === "ArrowRight" ? 1 : 2)) % 3;
                      setDay(next);
                      document.getElementById(`day-${next}`).focus();
                    }
                  }}
                  tabIndex={day === i ? 0 : -1}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="schedule-days">
              {days.map((events, index) => (
                <div key={index} id={`day-panel-${index}`}
                  className={`schedule-day ${day === index ? "is-active" : ""}`}>
                  <h3>Day {index + 1}<span>{["Friday", "Saturday", "Sunday"][index]} · Date TBD</span></h3>
                  {events.map((title, slot) => (
                    <div className="journey-stop" key={slot}>
                      <span>Time TBD</span>
                      <h4>{title}</h4>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <p className="schedule-note">The schedule may change as we get closer to the event.</p>
          </div>
        </section>
        <section id="sponsors" className="meadow-section sponsor-section">
          <h2>
            Our <em>sponsors.</em>
          </h2>
          <p>They helped make this wonderful event possible.</p>
          <div
            className="meadow-sponsors meadow-sponsors-coming-soon"
            aria-live="polite"
          >
            <p>Coming soon...</p>
          </div>
          <div className="sponsor-callout">
            <div>
              <h3>
                Want to help us <em>pull this off?</em>
              </h3>
              <p>
                Help students spend a weekend learning, building, and making
                friends.
              </p>
            </div>
            <a
              className="meadow-button secondary"
              href={`${email}?subject=WiNGHacks%20sponsorship`}
            >
              Become a sponsor
            </a>
          </div>
        </section>
        <section id="team" className="team-section">
          <img
            loading="lazy"
            decoding="async"
            className="garden-prop garden-pot"
            src={watercolorFlowerPot}
            alt=""
            aria-hidden="true"
          />
          <img
            loading="lazy"
            decoding="async"
            className="garden-prop garden-shovel"
            src={watercolorShovel}
            alt=""
            aria-hidden="true"
          />
          <div className="meadow-section">
            <h2>
              Meet <em>the garden.</em>
            </h2>
            <p className="team-intro">
              A little team with a lot of heart. Click on a flower!
            </p>
            <div className="garden-filters" aria-label="Filter committee">
              {groups.map((group) => (
                <button
                  key={group}
                  aria-pressed={filter === group}
                  onClick={() => {
                    setFilter(group);
                    setSelected(null);
                  }}
                >
                  {group.replace("Tech-support", "Tech support")}
                </button>
              ))}
            </div>
            <div className="garden-layout">
              <div className="flower-field">
                {members.map((m, i) => (
                  <button
                    key={m.id}
                    className={`flower-person ${selected === m.id ? "selected" : ""}`}
                    style={{
                      "--petal": ["#eeb6bc", "#bdbae7", "#f5d18e", "#b7cda2"][
                        i % 4
                      ],
                    }}
                    aria-label={`Meet ${m.name}, ${m.committee_position}`}
                    aria-haspopup="dialog"
                    aria-expanded={selected === m.id}
                    onClick={(event) =>
                      openBloom(
                        m.id,
                        event.currentTarget,
                        ["#eeb6bc", "#bdbae7", "#f5d18e", "#b7cda2"][i % 4],
                      )
                    }
                  >
                    <Flower active={selected === m.id} member={m} />
                    <span>{m.name.split(" ")[0]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
        <section id="community" className="community-section meadow-section">
          <header className="community-heading">
            <h2>Wish you were <em>here?</em></h2>
            <a
              className="meadow-button"
              href="https://www.instagram.com/winghacks/"
              target="_blank"
              rel="noopener noreferrer"
            >
              More on our Instagram @Winghacks
            </a>
          </header>
          <MemoryCarousel />
        </section>
        <section id="faq" className="faq-section">
          <div className="meadow-section faq-layout">
            <div>
              <h2>
                <em>Questions?</em>
                <br />
                We got you.
              </h2>
              <a className="text-link" href={email}>
                Email our team
              </a>
              <button
                className="gator-button"
                aria-label="Get an inspiration message from the WiNGHacks gator"
                onClick={() => {
                  setGatorSpeaking(true);
                  setGreeting(index => (index + 1) % gatorMessages.length);
                }}
              >
                <img
                  src={gatorSpeaking ? gatorTalking : gator}
                  className={gatorSpeaking ? "gator-is-talking" : undefined}
                  alt="A friendly flower-crowned gator"
                  loading="lazy"
                />
              </button>
              <p className="gator-greeting" aria-live="polite">
                {gatorSpeaking ? gatorMessages[greeting] : 'Click me for inspiration'}
              </p>
            </div>
            <div className="meadow-faqs">
              {faqs.map(([question, answer]) => (
                <details key={question}>
                  <summary>
                    {question}
                    <span aria-hidden="true">+</span>
                  </summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <MoonlitMeadow paused={motionPaused || reduceMotion} />
      </main>
      <footer className="meadow-footer">
        <a className="meadow-wordmark" href="#page-top">
          WiNGHacks
        </a>
        <p>Grown together 🌸</p>
        <div>
          <a href={email}>Contact</a>
          <a href="/privacy">Privacy policy</a>
          <a href="https://www.linkedin.com/company/winghacks" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href="https://static.mlh.io/docs/mlh-code-of-conduct.pdf" target="_blank" rel="noopener noreferrer">
            Code of conduct
          </a>
        </div>
        <small>
          © {new Date().getFullYear()} WiNGHacks · University of Florida
        </small>
      </footer>
      <BloomProfile
        member={member}
        origin={bloomOrigin}
        onClose={closeBloom}
        reducedMotion={motionPaused || reduceMotion}
      />
    </div>
  );
}

function TrackVine({ bottom }) {
  return (
    <svg className={bottom ? "track-vine bottom" : "track-vine"} viewBox="0 0 220 155" aria-hidden="true">
      <path d="M14 148 Q-3 125 19 87 C51 37 -10 6 9 37 S68 8 123 21 S184 46 212 14 M83 23 Q51 55 43 34 Q39 22 51 26" fill="none" stroke="#638353" strokeWidth="2.4" strokeLinecap="round" />
      {[[10,130,200],[16,94,35],[29,66,152],[28,49,10],[48,32,-69],[74,21,24],[100,19,-40],[129,23,41],[157,30,-65],[184,31,9]].map(([x,y,r], i) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M0 0 Q5 -19 32 -11 Q20 9 0 0" fill={i%2 ? "#86ab68" : "#aac276"} stroke="#698b53" />
          <path d="M0 0 L22 -8" stroke="#68874d" />
        </g>
      ))}
      {[[29,53],[119,20],[10,112]].map(([x,y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          {[0,72,144,216,288].map(r => <ellipse key={r} cy="-7" rx="5" ry="7" transform={`rotate(${r})`} fill="#ffc7b5" stroke="#db927b" />)}
          <circle r="5" fill="#ffdb77" />
        </g>
      ))}
    </svg>
  );
}

function TrackCarousel({ paused }) {
  const [step, setStep] = useState(0);
  const [autoRotate, setPlaying] = useState(true);
  const playing = autoRotate && !paused;
  const [visible, setVisible] = useState(false);
  const root = useRef(null);
  const details = useRef(null);
  const count = tracks.length;
  const active = ((step % count) + count) % count;
  const [title, description, , mascot] = tracks[active];

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    const timer = setInterval(() => setStep(n => n + 1), 6500);
    return () => clearInterval(timer);
  }, [playing, visible]);

  useEffect(() => {
    if (paused || step === 0) return;
    const animation = details.current.animate(
      [{ rotate: "0deg" }, { rotate: "1.1deg" }, { rotate: "-.5deg" }, { rotate: ".2deg" }, { rotate: "0deg" }],
      { duration: 900, easing: "ease-out" },
    );
    return () => animation.cancel();
  }, [step, paused]);

  function move(delta) {
    setPlaying(false);
    setStep(n => n + delta);
  }

  return (
    <div className="meadow-section track-carousel" ref={root} role="region" aria-label="Tracks" aria-roledescription="carousel"
      onKeyDown={event => {
        if (event.key === "ArrowRight") move(1);
        if (event.key === "ArrowLeft") move(-1);
      }}>
      <header>
        <h2>Tracks</h2>
        <p><em>What are we making?</em></p>
      </header>
      <div className="track-stage">
        <div className="track-orbit">
          {tracks.map(([name, , icon], index) => {
            const distance = (index - active + count) % count;
            return (
              <button key={name} type="button" aria-label={name} aria-pressed={active === index}
                style={{ "--orbit-angle": `${(step - index) * 360 / count}deg` }}
                onFocus={() => setPlaying(false)}
                onClick={() => move(distance > count / 2 ? distance - count : distance)}>
                <img src={icon} alt="" loading="lazy" />
              </button>
            );
          })}
        </div>
        <div className="track-details" ref={details}>
          <TrackVine />
          <TrackVine bottom />
          <div aria-live={playing ? "off" : "polite"} aria-atomic="true">
            <p className="track-mascot">{mascot}</p>
            <h3>{title}</h3>
            <p>{description}</p>
          </div>
          <div className="track-controls">
            <button type="button" aria-label="Previous track" onClick={() => move(-1)}>←</button>
            <span>{active + 1}/{count}</span>
            <button type="button" aria-label="Next track" onClick={() => move(1)}>→</button>
          </div>
        </div>
      </div>
    </div>
  );
}

const memories = [
  [opening, "Opening ceremony", "WiNGHacks 2026 opening slide projected in the auditorium", 2026],
  [presidents, "Past presidents", "Two presidents posing beneath a blue balloon arch", 2026],
  [purpleTeam, "Team huddle", "Four teammates in purple shirts gathered around their laptops", 2026],
  [bingo, "Bingo with BNY", "Participants playing bingo in a classroom", 2026],
  [hackers, "Mid-hack smiles", "Four hackers smiling around a table of laptops", 2026],
  [group, "Sending some love", "WiNGHacks team members making hearts with their hands", 2026],
  [photo, "A room full of possibility", "Students collaborating at WiNGHacks 2024", 2024],
  [workshop, "Your next “I get it!” moment", "A React workshop at WiNGHacks 2024", 2024],
  [community, "Build with a welcoming community", "The WiNGHacks 2024 organizing team", 2024],
];

function MemoryCarousel() {
  const [index, setIndex] = useState(0);
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width: 640px)").matches);
  const touch = useRef(null);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 640px)");
    const update = () => setMobile(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const size = mobile ? 1 : 3;
  const page = Math.floor(index / size);
  const pages = Math.ceil(memories.length / size);
  function move(direction) {
    setIndex(current => ((Math.floor(current / size) + direction + pages) % pages) * size);
  }

  return (
    <div role="region" aria-roledescription="carousel" aria-label="WiNGHacks photos"
      onKeyDown={event => {
        if (event.key === "ArrowRight") move(1);
        if (event.key === "ArrowLeft") move(-1);
      }}>
      <div className="memory-board"
        onTouchStart={event => { touch.current = event.touches[0]; }}
        onTouchEnd={event => {
          const start = touch.current;
          if (!start) return;
          const end = event.changedTouches[0];
          const dx = end.clientX - start.clientX;
          if (Math.abs(dx) > Math.max(45, Math.abs(end.clientY - start.clientY))) move(dx < 0 ? 1 : -1);
          touch.current = null;
        }}>
        <div className="memory-board-art" aria-hidden="true" />
        <div className="memory-grid">
          {memories.slice(page * size, (page + 1) * size).map(([src, caption, alt, year]) => (
            <figure key={src}>
              <span className="memory-pin" aria-hidden="true">
                <svg viewBox="0 0 32 40" width="24" height="30">
                  <path d="M16 24v13" stroke="#6b6655" strokeWidth="2" />
                  <path d="M10 10h12l-2 10 5 6H7l5-6z" fill="#b46e61" stroke="#744b40" strokeWidth="1.5" />
                  <ellipse cx="16" cy="9" rx="9" ry="5" fill="#f3b6aa" stroke="#744b40" strokeWidth="1.5" />
                  <path d="M11 8q4-3 8 0" fill="none" stroke="#fffbed" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </span>
              <img src={src} alt={alt} loading="lazy" />
              <figcaption>{caption}{year && <span>{year}</span>}</figcaption>
            </figure>
          ))}
        </div>
      <div className="track-controls memory-controls">
        <button type="button" aria-label="Previous photos" onClick={() => move(-1)}>←</button>
        <span aria-live="polite" aria-atomic="true">{page + 1}/{pages}</span>
        <button type="button" aria-label="Next photos" onClick={() => move(1)}>→</button>
      </div>
      </div>
    </div>
  );
}
