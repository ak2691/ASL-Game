import { PageTop } from './HomeCorner'
// Privacy policy. Must match what the app and server actually do: see "Privacy" in the repo CLAUDE.md.
// Any change to data handling updates this page and UPDATED in the same change.
const UPDATED = 'December 4, 2026'
const CONTACT = <a href="mailto:support@abracaduel.com">support@abracaduel.com</a>

export function PrivacyPage({ onHome }: { onHome: () => void }) {
  return (
    <main className="page info-page privacy-page">
      <PageTop crumb="Privacy" color="#6be38a" onBack={onHome} back="Home" />
      {/* Approved mockup-privacy (Dec 4): one centred column that scrolls. */}
      <div className="pv">
        <div className="pv-doc">
          <h2>Privacy</h2>
          <p className="pv-note">Updated {UPDATED}</p>

      <section className="pv-sec short" id="pv-the-short-version">
        <h3>The short version</h3>
        <ul className="info-list">
          <li>Your camera video never leaves your device.</li>
          <li>You can play without an account.</li>
          <li>No ads, no analytics and no tracking cookies. We don't sell or share your data.</li>
        </ul>
      </section>

      <section className="pv-sec" id="pv-your-camera">
        <h3>Your camera</h3>
        <ul className="info-list">
          <li>The game needs your camera to see your hand signs and drawings.</li>
          <li>Hand tracking runs inside your browser, on your device. We don't save any hand-tracking data.</li>
          <li>Your video is never recorded, saved or uploaded. Nobody else sees it, including us and your opponent.</li>
          <li>In online matches, your opponent only sees your element, your drawn lines and your spells.</li>
          <li>The camera turns off when you leave a match or close the page.</li>
        </ul>
      </section>

      <section className="pv-sec" id="pv-what-stays-on-your-device">
        <h3>What stays on your device</h3>
        <ul className="info-list">
          <li>Your settings, theme, chosen background and bot progress are kept in your browser's storage.</li>
          <li>Clearing this site's data in your browser erases them.</li>
        </ul>
      </section>

      <section className="pv-sec" id="pv-what-reaches-our-server">
        <h3>What reaches our server</h3>
        <ul className="info-list">
          <li>In online matches, your signs, drawn lines and spells are sent to run the match. They aren't saved.</li>
          <li>Finished online matches are saved: who played, who won, ratings and match stats.</li>
          <li>Quick chat lines aren't saved. There's no text chat.</li>
          <li>Your IP address is used only for a short time to limit spam and overload. We don't store it.</li>
        </ul>
      </section>

      <section className="pv-sec" id="pv-accounts">
        <h3>Accounts</h3>
        <ul className="info-list">
          <li>An account is optional. Guests can play everything except Ranked.</li>
          <li>If you sign in with Google, we get your Google ID, name and email. We never show your email to anyone and never send you marketing email.</li>
          <li>We store your wizard name, portrait, ratings, match history, friends and blocks.</li>
          <li>Other players see your wizard name, portrait and match results.</li>
          <li>We don't get or store any password.</li>
        </ul>
      </section>

      <section className="pv-sec" id="pv-cookies">
        <h3>Cookies</h3>
        <ul className="info-list">
          <li>One sign-in cookie keeps you signed in for up to 30 days. Only our server can read it.</li>
          <li>A short-lived cookie protects the Google sign-in step.</li>
          <li>Guests get no cookies.</li>
        </ul>
      </section>

      <section className="pv-sec" id="pv-who-handles-the-data">
        <h3>Who handles the data</h3>
        <ul className="info-list">
          <li>Amazon Web Services hosts the game, its database and its backups.</li>
          <li>Google handles sign-in.</li>
          <li>Fonts and the hand-tracking program are served by us, not by other companies.</li>
        </ul>
      </section>

      <section className="pv-sec" id="pv-your-data-your-call">
        <h3>Your data, your call</h3>
        <ul className="info-list">
          <li>You can delete your account any time: your profile, then Edit wizard, then Delete account.</li>
          <li>Deleting removes your wizard, email, ratings, friends and sign-in. Past match results stay for the other players in them, shown as Deleted wizard.</li>
          <li>To see or fix your account data, contact us at {CONTACT} from your sign-in email.</li>
        </ul>
      </section>

      <section className="pv-sec" id="pv-children">
        <h3>Children</h3>
        <ul className="info-list">
          <li>The game isn't meant for children under 13. If a child under 13 made an account, contact us and we'll delete it.</li>
        </ul>
      </section>

      <section className="pv-sec" id="pv-changes">
        <h3>Changes</h3>
        <ul className="info-list">
          <li>When this policy changes, the date below changes too.</li>
          <li>Last updated {UPDATED}.</li>
        </ul>
      </section>
        </div>
      </div>
    </main>
  )
}
