import React from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';

// API keys used to be requested here. They are now created in the web app, so old links
// to /register land on this page instead of a 404.
const API_KEY_PAGE = 'https://app.modelhealth.io/dashboard/accounts/api-key';
const SIGNUP_PAGE = 'https://app.modelhealth.io/signup';

export default function Register() {
  return (
    <Layout title="Get API Key" description="Create a Model Health SDK API key in the web app">
      <main className="container margin-vert--xl">
        <div className="row">
          <div className="col col--6 col--offset-3">
            <h1>Get an API key</h1>
            <p>
              API keys are now created in the Model Health web app. Log in and open{' '}
              <strong>Account → API key</strong> (available on Expert plans and up).
            </p>
            <p>
              No account yet? Create one first at{' '}
              <Link to={SIGNUP_PAGE}>app.modelhealth.io/signup</Link>, then create your key.
            </p>
            <div className="margin-top--lg">
              <Link className="button button--primary button--lg margin-right--md" to={API_KEY_PAGE}>
                Go to API key
              </Link>
              <Link className="button button--secondary button--lg" to={SIGNUP_PAGE}>
                Create an account
              </Link>
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
}
