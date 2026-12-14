import { useRef, lazy, Suspense } from "react";
import "./App.css";
import "./App-mobile.css";
import "./action-links.css";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";

import RequireSession from "./components/auth/RequireSession";
import { LoadingSequence, LoadingSignal } from "./components/auth/LoadingSequence";

import MeadowHome from "./components/pages/MeadowHome";

const Header = lazy(() => import("./components/Header"));
const SignUp = lazy(() => import("./components/pages/applications/SignUp"));
const Login = lazy(() => import("./components/pages/applications/Login"));
const UserPortal = lazy(
  () => import("./components/pages/applications/UserPortal"),
);
const VerificationEmail = lazy(
  () => import("./components/pages/applications/VerificationEmail"),
);
const NotifyEmail = lazy(
  () => import("./components/pages/applications/NotifyEmail"),
);

const ForgetPassword = lazy(
  () => import("./components/pages/applications/ForgetPassword"),
);
const Footer = lazy(() => import("./components/Footer"));
const Privacy = lazy(() => import("./components/pages/Privacy"));
const Attendance = lazy(() => import("./components/pages/Attendance"));

function LegacyHeader({ headerRef }) {
  const { pathname } = useLocation();
  return pathname === '/attendance' ? <Header ref={headerRef} /> : null;
}
function LegacyFooter() {
  const { pathname } = useLocation();
  return pathname === '/attendance' ? <Footer /> : null;
}

function App() {
  const ref = useRef({});
  const portalAdminOnly = process.env.REACT_APP_PORTAL_ADMIN_ONLY === "true";

  return (
    <LoadingSequence><div className="app">
      <Router>
        <Suspense fallback={<LoadingSignal />}>
          <LegacyHeader headerRef={ref} />
          <div className="App">
            <Routes>
              <Route path="/" element={<MeadowHome />} />
              <Route path="/privacy" element={<Privacy />} />

              <Route path="/login" element={<Login />}></Route>
              <Route path="/signup" element={<SignUp />}></Route>
              <Route path="/portal" element={<RequireSession admin={portalAdminOnly}><UserPortal /></RequireSession>} />
              <Route path="/apply" element={<RequireSession admin={portalAdminOnly}><Navigate to="/portal?tab=application" replace /></RequireSession>} />
              <Route path="/admin/applications" element={<RequireSession admin><Navigate to="/portal?tab=review" replace /></RequireSession>} />
              <Route path="/portal/:id" element={<Navigate to="/portal" replace />} />
              <Route
                path="/verify/:token"
                element={<VerificationEmail />}
              ></Route>
              <Route
                path="/notify/email/:emailToken"
                element={<NotifyEmail />}
              ></Route>
              <Route
                path="/admin/sendResult"
                element={<RequireSession admin><Navigate to="/portal?tab=review" replace /></RequireSession>}
              ></Route>
              <Route path="/admin/sendResult/:id" element={<Navigate to="/admin/sendResult" replace />} />
              <Route
                path="/forgot-password"
                element={<ForgetPassword />}
              ></Route>
              <Route path="/forgetPassword" element={<Navigate to="/forgot-password" replace />} />
              <Route path="/attendance" element={<Attendance />}></Route>
            </Routes>
            <LegacyFooter />
          </div>
        </Suspense>
      </Router>
    </div></LoadingSequence>
  );
}

export default App;
