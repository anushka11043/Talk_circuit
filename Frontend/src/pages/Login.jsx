import { useState } from "react";
import { ArrowRight, MessageCircle } from "lucide-react";
import Chat from "./Chat.jsx";

const LOGO_SRC = "/chatLogo.png";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-100";

export default function Login() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();
    if (busy) return;

    const form = new FormData(event.currentTarget);
    setError("");
    setBusy(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: String(form.get("username")).trim(),
          password: form.get("password"),
        }),
      });

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || "Could not sign in. Please try again.");
      }

      const profile = await fetch("/api/auth/me");
      if (!profile.ok) {
        throw new Error("Could not verify your login session.");
      }

      setUser(await profile.json());
      setShowPassword(false);
    } catch (requestError) {
      setError(
        requestError instanceof TypeError
          ? "Could not reach the server. Please try again."
          : requestError.message,
      );
    } finally {
      setBusy(false);
    }
  }

  if (user) {
    return <Chat user={user} onLogout={() => setUser(null)} />;
  }

  const brand = (
    <div className="flex items-center gap-3 text-lg font-semibold tracking-tight">
      <span className="grid bg-white shadow-sm h-11 w-11 shrink-0 place-items-center rounded-xl text-violet-700 ring-1 ring-violet-200">
        {logoFailed ? (
          <MessageCircle size={22} aria-hidden="true" />
        ) : (
          <img
            src={LOGO_SRC}
            alt=""
            className="object-contain w-8 h-8"
            onError={() => setLogoFailed(true)}
          />
        )}
      </span>

      Talk Circuit
    </div>
  );

  return (
    <main className="grid min-h-[100dvh] bg-[#edf1fb] p-3 text-slate-900 sm:p-6 lg:p-8">
      <div className="grid min-w-0 overflow-hidden rounded-[2rem] border border-white bg-white shadow-xl shadow-violet-950/10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="login-hero relative hidden overflow-hidden bg-gradient-to-br from-[#25114c] via-[#432487] to-[#28175e] p-10 text-white lg:flex lg:flex-col xl:p-14">
          <div
            aria-hidden="true"
            className="login-ring pointer-events-none absolute -bottom-36 -right-28 h-[30rem] w-[30rem] rounded-full border border-white/15 bg-violet-500/20"
          />

          <div
            aria-hidden="true"
            className="absolute border rounded-full pointer-events-none login-ring login-ring--inner -bottom-20 -right-12 h-96 w-96 border-white/15"
          />

          <div className="relative">{brand}</div>

          <div className="relative py-16 my-auto login-hero-copy">
            <p className="max-w-[12ch] text-5xl font-semibold leading-[1.02] tracking-tight xl:text-7xl">
              Your conversations, live.
            </p>
            <p className="max-w-xs mt-5 text-base leading-7 text-violet-200">
              See who’s online and pick up where you left off.
            </p>
          </div>
        </div>

        <section
          aria-labelledby="login-title"
          className="grid min-w-0 px-6 py-10 place-items-center sm:px-10 lg:px-12"
        >
          <div className="w-full max-w-sm login-form-panel">
            <div className="mb-8 lg:hidden">{brand}</div>

            <h1
              id="login-title"
              className="text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Welcome back
            </h1>

            <p className="mt-3 mb-8 text-sm text-slate-600">
              Sign in to Talk Circuit.
            </p>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label
                  htmlFor="username"
                  className="block mb-2 text-sm font-semibold"
                >
                  Username
                </label>
                <input
                  id="username"
                  name="username"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Enter your username"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block mb-2 text-sm font-semibold"
                >
                  Password
                </label>

                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className={`${inputClass} pr-20`}
                    required
                  />

                  <button
                    type="button"
                    aria-controls="password"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute px-3 text-sm font-semibold rounded-lg inset-y-1 right-1 text-violet-700 hover:bg-violet-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="px-4 py-3 text-sm rounded-xl bg-rose-50 text-rose-800"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="circuit-send flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3.5 font-semibold text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-600 disabled:cursor-wait disabled:opacity-60"
              >
                {busy ? "Signing in…" : "Sign in"}
                {!busy && <ArrowRight size={18} aria-hidden="true" />}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}