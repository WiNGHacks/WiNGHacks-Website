import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  FiBookOpen,
  FiFileText,
  FiLogOut,
  FiMapPin,
  FiCalendar,
  FiClock,
  FiCheck,
  FiRefreshCw,
  FiBarChart2,
  FiClipboard,
} from "react-icons/fi";
import { useSession } from "../../auth/SessionProvider";
import HackerApplication from "../../applications/HackerApplication";
import AdminApplications from "../../applications/AdminApplications";
import RSVPForm from "./RSVPForm";
import PortalLocation from "./PortalLocation";
import flower from "../../pictures/meadow/about-flower-bloom.webp";
import "../MeadowHome.css";
import "./UserPortal.css";

const Analytics = React.lazy(() => import("../../applications/Analytics"));

const states = {
  "Not Applied": {
    label: "Not applied",
    text: "You haven’t submitted an application yet.",
    step: 0,
    tone: "peach",
  },
  Applied: {
    label: "Application received",
    text: "Your application is under review. Check here for your decision.",
    step: 1,
    tone: "lavender",
  },
  Waitlisted: {
    label: "Waitlisted",
    text: "We’ll email you if a spot becomes available.",
    step: 2,
    tone: "lavender",
  },
  Accepted: {
    label: "Accepted",
    text: "Complete your RSVP below to confirm whether you’ll attend.",
    step: 3,
    tone: "sage",
  },
  Rejected: {
    label: "Not selected",
    text: "We’re unable to offer you a spot this time. Thank you for applying.",
    step: 2,
    tone: "peach",
  },
};

export function applicationState(user) {
  if (user.status === "Accepted" && user.acceptedRSVP === "yes")
    return {
      label: "Attendance confirmed",
      text: "Your RSVP is saved. Arrival details will be sent to your email.",
      step: 4,
      tone: "sage",
    };
  if (user.status === "Accepted" && user.acceptedRSVP === "no")
    return {
      label: "Offer declined",
      text: "Your decision not to attend has been saved.",
      step: 4,
      tone: "peach",
    };
  return (
    states[user.status] || {
      label: "Status unavailable",
      text: "Refresh your status or contact the team if this continues.",
      step: -1,
      tone: "peach",
    }
  );
}

export function timelineStep(user) {
  if (user.status === "Accepted") return user.acceptedRSVP === "yes" ? 4 : 3;
  if (["Waitlisted", "Rejected"].includes(user.status)) return 2;
  if (user.status === "Applied") return 1;
  return user.status === "Not Applied" ? 0 : -1;
}

function Information({ user, openApplication }) {
  const decisionReleased = ['Accepted', 'Waitlisted', 'Rejected'].includes(user.status);
  const currentStep = timelineStep(user);
  const milestones = [
    ["Application", "Complete your hacker application when applications open."],
    [
      "Application review",
      "Our team reviews your application. Your status will update in the Application tab.",
    ],
    [
      "Decision released",
      "View application updates in the Application tab.",
    ],
    [
      "Confirm attendance",
      "Attendance information will be available in the Application tab.",
    ],
    ["Event day", "Meet your fellow hackers and bring your ideas to life."],
  ];
  return (
    <>
      <section className="portal-welcome">
        <div>
          <h1>Welcome {user.firstName || "hacker"}</h1>
          <button className="portal-button" onClick={openApplication}>
            {decisionReleased ? 'View decision' : 'View my application'} <FiFileText aria-hidden="true" />
          </button>
        </div>
        <img className="portal-welcome-flower" src={flower} alt="" />
      </section>
      <div className="portal-info-stack">
        {user.status === "Accepted" && (
          <section className="portal-card portal-schedule" aria-labelledby="hacker-schedule-title">
            <div className="portal-section-heading">
              <div>
                <h2 id="hacker-schedule-title">Hacker schedule</h2>
                <p>Schedule coming soon.</p>
              </div>
              <FiClock aria-hidden="true" />
            </div>
          </section>
        )}
        <section className="portal-card portal-about">
          <h2>WiNGHacks</h2>
          <p>
            WiNGHacks is a student led hackathon at the University of Florida
            celebrating women, nonbinary, and gender nonconforming people in
            technology. Come to learn, create, and connect. Whether it’s your
            first line of code or your next big project, build it here!
          </p>
        </section>
        <section className="portal-card portal-timeline">
          <div className="portal-section-heading">
            <div>
              <h2>Timeline</h2>
              <p>
                Dates will be announced. Your progress is highlighted below.
              </p>
            </div>
            <FiCalendar aria-hidden="true" />
          </div>
          <ol aria-label="Your hacker timeline">
            {milestones.map(([title, detail], index) => (
              <li
                key={title}
                className={
                  index < currentStep
                    ? "is-complete"
                    : index === currentStep
                      ? "is-current"
                      : ""
                }
                aria-current={index === currentStep ? "step" : undefined}
              >
                <span className="portal-timeline-number" aria-hidden="true">
                  {index < currentStep ? <FiCheck /> : index + 1}
                </span>
                <div className="portal-milestone">
                  <span className="portal-date">Date to be announced</span>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                  {index === 2 && decisionReleased && (
                    <button className="portal-text-button" onClick={openApplication}>View decision <FiFileText aria-hidden="true" /></button>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="portal-card portal-location">
          <div className="portal-section-heading">
            <div>
              <h2>Event location</h2>
              <p>University of Florida · Newell Hall</p>
            </div>
            <FiMapPin aria-hidden="true" />
          </div>
          <PortalLocation />
        </section>
      </div>
    </>
  );
}

function Application({ user, state, refresh, refreshing, error, onRSVP }) {
  const [applicationClosed, setApplicationClosed] = useState(false);
  const needsRSVP =
    user.status === "Accepted" && !["yes", "no"].includes(user.acceptedRSVP);
  return (
    <>
      <div className="portal-page-heading">
        <h1>My application</h1>
        {!applicationClosed && <p>Tell us a bit about yourself and what brings you to WiNGHacks!</p>}
      </div>
      {!applicationClosed && <section
        className={`portal-application-banner portal-application-status ${state.tone}`}
        aria-label="Application status"
      >
        <div>
          <h2>{state.label}</h2>
          <p>{state.text}</p>
        </div>
        <button
          className="portal-text-button"
          onClick={refresh}
          disabled={refreshing}
        >
          <FiRefreshCw aria-hidden="true" />
          {refreshing ? "Checking…" : "Refresh status"}
        </button>
      </section>}
      {error && (
        <p className="portal-error" role="alert">
          {error}
        </p>
      )}
      {user.status !== "Not Applied" && (
        <ol className="portal-progress" aria-label="Application progress">
          {["Apply", "Review", "Decision", "RSVP"].map((label, index) => (
            <li
              key={label}
              className={
                index < state.step
                  ? "complete"
                  : index === state.step
                    ? "current"
                    : ""
              }
              aria-current={index === state.step ? "step" : undefined}
            >
              <span>
                {index < state.step ? (
                  <FiCheck aria-label="Completed" />
                ) : (
                  index + 1
                )}
              </span>
              {label}
            </li>
          ))}
        </ol>
      )}
      {needsRSVP && (
        <section className="portal-card portal-rsvp">
          <h2>RSVP</h2>
          <RSVPForm
            id={user._id}
            firstName={user.firstName}
            lastName={user.lastName}
            setAlreadyRSVP={() => {}}
            setRSVPStatus={onRSVP}
          />
        </section>
      )}
      <HackerApplication onClosedChange={setApplicationClosed} />
    </>
  );
}

// Keep visited workspaces mounted so tab navigation preserves drafts, steps,
// filters, and unsaved review notes. Unvisited tabs do not fetch or create data.
function PortalPanel({ active, children }) {
  const [opened, setOpened] = useState(active);
  useEffect(() => {
    if (active) setOpened(true);
  }, [active]);
  return (
    <div className="portal-panel" hidden={!active}>
      {(active || opened) && children}
    </div>
  );
}

export default function UserPortal() {
  const session = useSession();
  return <PortalWorkspace session={session} />;
}

export function PortalWorkspace({ session, demo = false }) {
  const { user: sessionUser, api, signOut } = session;
  const [user, setUser] = useState(sessionUser);
  const [params, setParams] = useSearchParams();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [logoutError, setLogoutError] = useState("");
  useEffect(() => {
    setUser(sessionUser);
  }, [sessionUser]);
  if (!user) return null;
  const active = ["application", "review", "analytics"].includes(params.get("tab"))
    ? params.get("tab")
    : "information";
  const isAdmin = sessionUser?.admin === true;
  const state = applicationState(user);
  const refresh = async () => {
    setRefreshing(true);
    setError("");
    try {
      const { data } = await api.get("/users/me");
      setUser(data);
    } catch {
      setError("We couldn’t refresh your status. Please try again.");
    } finally {
      setRefreshing(false);
    }
  };
  const logout = async () => {
    try {
      await signOut();
    } catch {
      setLogoutError("Unable to sign out. Please try again.");
    }
  };
  return (
    <div className="meadow-site hacker-portal">
      <a className="meadow-skip" href="#portal-content">
        Skip to content
      </a>
      <aside className="portal-sidebar">
        <Link
          to="/"
          className="portal-logo portal-pastel-wordmark"
          aria-label="WiNGHacks home"
        >
          <span aria-hidden="true">
            {Array.from("WiNGHacks").map((letter, index) => (
              <span key={index}>{letter}</span>
            ))}
          </span>
        </Link>
        <p className="portal-sidebar-caption">Hacker portal</p>
        <details className="portal-mobile-account">
          <summary aria-label="Account menu">
            <span className="menu-icon" aria-hidden="true"><span /><span /><span /></span>
          </summary>
          <div className="portal-mobile-account-menu">
            <div className="portal-mobile-identity">
              <strong>{user.firstName || 'Hacker'}</strong>
              <span>{user.email}</span>
            </div>
            <Link to="/">Back to front page</Link>
            <button type="button" className="portal-signout" onClick={logout}><FiLogOut aria-hidden="true" /> Sign out</button>
            {logoutError && <p role="alert">{logoutError}</p>}
          </div>
        </details>
        <nav aria-label="Portal menu">
          <Link
            to="/portal"
            aria-current={active === "information" ? "page" : undefined}
          >
            <FiBookOpen aria-hidden="true" />
            <span>Information</span>
          </Link>
          <Link
            to="/portal?tab=application"
            aria-current={active === "application" ? "page" : undefined}
          >
            <FiFileText aria-hidden="true" />
            <span>Application</span>
          </Link>
          {isAdmin && (
            <Link
              to="/portal?tab=review"
              aria-current={active === "review" ? "page" : undefined}
            >
              <FiClipboard aria-hidden="true" />
              <span>Review (Admin)</span>
            </Link>
          )}
          {isAdmin && <Link to="/portal?tab=analytics" aria-current={active === "analytics" ? "page" : undefined}><FiBarChart2 aria-hidden="true" /><span>Analytics</span></Link>}
        </nav>
        <div className="portal-sidebar-bottom">
          <Link to="/" className="portal-back">
            Back to front page
          </Link>
          <div className="portal-account">
            <span className="portal-avatar" aria-hidden="true">
              {user.firstName?.charAt(0) || "W"}
            </span>
            <div>
              <strong>{user.firstName || "Hacker"}</strong>
              <span>{user.email}</span>
            </div>
          </div>
          <button className="portal-signout" onClick={logout}>
            <FiLogOut aria-hidden="true" />
            <span>Sign out</span>
          </button>
          {logoutError && <p role="alert">{logoutError}</p>}
        </div>
      </aside>
      <main id="portal-content" className="portal-main" tabIndex={-1}>
        {active === "information" && (
          <Information
            user={user}
            state={state}
            openApplication={() => setParams({ tab: "application" })}
          />
        )}
        <PortalPanel
          key={`application-${sessionUser?.clerkUserId}`}
          active={active === "application"}
        >
          {demo ? <p>Application editing is disabled in this preview.</p> : <Application
            user={user}
            state={state}
            refresh={refresh}
            refreshing={refreshing}
            error={error}
            onRSVP={(acceptedRSVP) =>
              setUser((current) => ({ ...current, acceptedRSVP }))
            }
          />}
        </PortalPanel>
        {isAdmin ? (
          <PortalPanel
            key={`review-${sessionUser.clerkUserId}`}
            active={active === "review"}
          >
            {demo ? <p>Application review is disabled in this preview.</p> : <AdminApplications />}
          </PortalPanel>
        ) : (
          ["review", "analytics"].includes(active) && (
            <section className="portal-card" role="alert">
              <h1>Organizer access only</h1>
              <p>{active === "analytics" ? "You do not have permission to view analytics." : "You do not have permission to review applications."}</p>
              <Link className="portal-button" to="/portal">
                Return to information
              </Link>
            </section>
          )
        )}
        {isAdmin && (
          <PortalPanel key={`analytics-${sessionUser.clerkUserId}`} active={active === "analytics"}>
            <React.Suspense fallback={<p>Loading analytics…</p>}>
              <Analytics api={api} active={active === "analytics"} demo={demo} />
            </React.Suspense>
          </PortalPanel>
        )}
      </main>
    </div>
  );
}
