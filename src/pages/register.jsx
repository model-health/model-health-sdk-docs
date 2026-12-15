import React, { useState } from 'react';
import Layout from '@theme/Layout';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import styles from './register.module.css';

const PROD_APP_URL = 'https://app.modelhealth.io';

function getApiBaseUrl(siteConfig) {
  const { DOCUSAURUS_API_URL, BUILD_ENV } = siteConfig.customFields || {};
  if (DOCUSAURUS_API_URL) return DOCUSAURUS_API_URL;
  return BUILD_ENV === 'dev' ? 'https://dev.modelhealth.io' : 'https://api.modelhealth.io';
}

// Calls the Model Health API and throws an Error with a readable message on failure.
async function callApi(baseUrl, path, { token, body } = {}) {
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Required: /verify/ and /reset-otp-challenge/ list an HTML renderer first and
        // fail on the browser's default `Accept: */*`.
        Accept: 'application/json',
        ...(token ? { Authorization: `Token ${token}` } : {}),
      },
      body: JSON.stringify(body || {}),
    });
  } catch (e) {
    throw new Error('Could not reach the Model Health server. Please try again.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch (e) {
    // Non-JSON response; fall through to the generic message below.
  }

  if (!response.ok) {
    const message = data && (data.detail || data.message || (data.non_field_errors || [])[0]);
    const error = new Error(message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

const STEP_LOGIN = 'login';
const STEP_OTP = 'otp';
const STEP_KEY = 'key';
const STEP_SENT = 'sent';

const SUBTITLES = {
  [STEP_LOGIN]: 'Log in to your Model Health account to request an API key.',
  [STEP_OTP]: 'Enter the verification code we emailed you.',
  [STEP_KEY]: 'Request an API key. It will be sent to your account email address.',
  [STEP_SENT]: 'Your API key is on its way.',
};

export default function Register() {
  const { siteConfig } = useDocusaurusContext();
  const apiBaseUrl = getApiBaseUrl(siteConfig);
  const appUrl = (siteConfig.customFields || {}).DOCUSAURUS_APP_URL || PROD_APP_URL;

  const [step, setStep] = useState(STEP_LOGIN);
  // The session token is held in memory only: it is never written to storage,
  // so closing or reloading the tab logs the user out.
  const [token, setToken] = useState(null);
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [otpCode, setOtpCode] = useState('');
  const [keyName, setKeyName] = useState('Default Key');
  const [sentTo, setSentTo] = useState('');
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [status, setStatus] = useState({ type: null, message: '' });

  const loading = status.type === 'loading';

  const run = async (action) => {
    setStatus({ type: 'loading', message: '' });
    try {
      await action();
      // Only clear the spinner: an action may have set its own message (e.g. "code resent").
      setStatus((current) => (current.type === 'loading' ? { type: null, message: '' } : current));
    } catch (error) {
      setStatus({ type: 'error', message: error.message });
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    run(async () => {
      const data = await callApi(apiBaseUrl, '/login/', {
        body: { username: credentials.username.trim(), password: credentials.password },
      });
      setToken(data.token);
      setCredentials({ username: '', password: '' });
      // A trusted device skips the emailed code.
      setStep(data.otp_challenge_sent ? STEP_OTP : STEP_KEY);
    });
  };

  const handleVerify = (e) => {
    e.preventDefault();
    run(async () => {
      await callApi(apiBaseUrl, '/verify/', { token, body: { otp_token: otpCode.trim() } });
      setOtpCode('');
      setStep(STEP_KEY);
    });
  };

  const handleResendCode = () => {
    run(async () => {
      await callApi(apiBaseUrl, '/reset-otp-challenge/', { token });
      setStatus({ type: 'info', message: 'A new code has been sent to your email.' });
    });
  };

  const handleRequestKey = (e) => {
    e.preventDefault();
    run(async () => {
      const data = await callApi(apiBaseUrl, '/register-api-key/', {
        token,
        body: { key_name: keyName.trim() || 'Default Key' },
      });
      setSentTo(data.email);
      setStep(STEP_SENT);
    });
  };

  const handleLogout = () => {
    setToken(null);
    setOtpCode('');
    setStatus({ type: null, message: '' });
    setStep(STEP_LOGIN);
  };

  const alerts = (
    <>
      {status.type === 'error' && (
        <div className={`${styles.alert} ${styles.alertError}`}>{status.message}</div>
      )}
      {status.type === 'info' && (
        <div className={`${styles.alert} ${styles.alertSuccess}`}>{status.message}</div>
      )}
    </>
  );

  return (
    <Layout title="Get API Key" description="Request a Model Health SDK API key">
      <div className={styles.registerContainer}>
        <div className={styles.registerContent}>
          <h1>Get Your API Key</h1>
          <p className={styles.subtitle}>{SUBTITLES[step]}</p>

          {step === STEP_LOGIN && (
            <form onSubmit={handleLogin} className={styles.form}>
              <div className={styles.formGroup}>
                <label htmlFor="username">Email Address</label>
                <input
                  type="email"
                  id="username"
                  name="username"
                  autoComplete="username"
                  value={credentials.username}
                  onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                  required
                  placeholder="alex@example.com"
                  disabled={loading}
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  value={credentials.password}
                  onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                  required
                  disabled={loading}
                />
              </div>

              {alerts}

              <button
                type="submit"
                className={styles.submitButton}
                disabled={loading || !credentials.username || !credentials.password}
              >
                {loading ? 'Logging in...' : 'Log in'}
              </button>

              <p className={styles.stepNote}>
                No account yet?{' '}
                <a href={`${appUrl}/signup`} target="_blank" rel="noopener noreferrer">
                  Create one
                </a>
                , verify your email, then come back here to log in. Your API key is always sent
                to the email address of the account you log in with.
              </p>
            </form>
          )}

          {step === STEP_OTP && (
            <form onSubmit={handleVerify} className={styles.form}>
              <div className={styles.formGroup}>
                <label htmlFor="otp">Verification Code</label>
                <input
                  type="text"
                  id="otp"
                  name="otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  required
                  disabled={loading}
                />
                <small>Check your inbox (and spam folder) for an email from Model Health.</small>
              </div>

              {alerts}

              <button type="submit" className={styles.submitButton} disabled={loading || !otpCode.trim()}>
                {loading ? 'Verifying...' : 'Verify'}
              </button>

              <p className={styles.stepNote}>
                <button type="button" className={styles.linkButton} onClick={handleResendCode} disabled={loading}>
                  Resend code
                </button>
                {' · '}
                <button type="button" className={styles.linkButton} onClick={handleLogout} disabled={loading}>
                  Use a different account
                </button>
              </p>
            </form>
          )}

          {step === STEP_KEY && (
            <form onSubmit={handleRequestKey} className={styles.form}>
              <div className={styles.formGroup}>
                <label htmlFor="key_name">API Key Name (Optional)</label>
                <input
                  type="text"
                  id="key_name"
                  name="key_name"
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  maxLength={128}
                  placeholder="e.g., Production, Development"
                  disabled={loading}
                />
                <small>Give your API key a memorable name to help you organize multiple keys.</small>
              </div>

              <div className={styles.checkboxGroup}>
                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={agreedPrivacy}
                    onChange={(e) => setAgreedPrivacy(e.target.checked)}
                    disabled={loading}
                  />
                  <span>I confirm that I have read the <a href="https://www.modelhealth.io/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy and Security Policy</a> of Model Health</span>
                </label>
                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    disabled={loading}
                  />
                  <span>I confirm that I have read and agree to the <a href="https://www.modelhealth.io/terms-and-conditions" target="_blank" rel="noopener noreferrer">Terms and Conditions</a> of Model Health</span>
                </label>
              </div>

              {alerts}

              <button
                type="submit"
                className={styles.submitButton}
                disabled={loading || !agreedPrivacy || !agreedTerms}
              >
                {loading ? 'Sending...' : 'Email me an API key'}
              </button>

              <p className={styles.stepNote}>
                <button type="button" className={styles.linkButton} onClick={handleLogout} disabled={loading}>
                  Log out
                </button>
              </p>
            </form>
          )}

          {step === STEP_SENT && (
            <div className={styles.successContainer}>
              <div className={`${styles.alert} ${styles.alertSuccess}`}>
                <strong>Check your inbox.</strong> We sent your API key to {sentTo}.
              </div>

              <div className={styles.warning}>
                Store the key securely: it is only shown in that email and cannot be shown again.
                If you didn't receive it within a few minutes, check your spam folder.
              </div>

              <div className={styles.nextSteps}>
                <h3>Next Steps</h3>
                <ol>
                  <li>Open the email and copy your API key</li>
                  <li>Follow the <a href="/docs/getting-started/installation">Installation Guide</a></li>
                  <li>Check out the <a href="/docs/getting-started/quick-start">Quick Start</a> to begin using the SDK</li>
                </ol>
              </div>

              <button
                onClick={() => {
                  setStatus({ type: null, message: '' });
                  setStep(STEP_KEY);
                }}
                className={styles.secondaryButton}
              >
                Request Another Key
              </button>
              {' '}
              <button onClick={handleLogout} className={styles.secondaryButton}>
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
