export default /*html*/`
  <div class="not-found">
    <MainHeader title="404"></MainHeader>

    <main>
      <h1>404</h1>
      <p>That page doesn’t exist. It may have moved, or the link has a typo.</p>
      <div class="not-found-links">
        <router-link to="/" class="go-back">← Back home</router-link>
        <router-link to="/roadmap" class="go-back">See the roadmap</router-link>
      </div>
    </main>
  </div>
`;
