export default /*html*/`
  <div class="friends">
    <MainHeader subtitle="Friends" />

    <main class="page narrow">
      <section class="hero stacked">
        <p class="eyebrow">Friends</p>
        <h1>Friends</h1>
        <p class="muted">
          Add the collectors you trade with. In <router-link to="/profile">Profile</router-link> you choose
          whether anyone or only your friends can message you.
        </p>
      </section>

      <div v-if="authStore.status === 'checking'" class="empty"><div class="spinner"></div></div>

      <div v-else-if="!authStore.uid" class="empty">
        <h2>Sign in to add friends</h2>
        <button type="button" class="btn" :disabled="authStore.status !== ''" @click="authStore.signIn()">Sign in with Google</button>
      </div>

      <template v-else>
        <form class="panel add-friend" @submit.prevent="add">
          <h2>Add a friend</h2>
          <div class="add-friend-row">
            <div class="prefixed">
              <span class="prefix">@</span>
              <input
                v-model="search"
                type="text"
                maxlength="20"
                autocomplete="off"
                autocapitalize="none"
                spellcheck="false"
                placeholder="username"
                aria-label="Username"
              />
            </div>
            <button type="submit" class="btn" :disabled="!search.trim() || adding">{{ adding ? 'Sending…' : 'Send request' }}</button>
          </div>
          <p v-if="addMessage" class="small" :class="addOk ? 'ok' : 'error'" role="status">{{ addMessage }}</p>
        </form>

        <p v-if="socialStore.error" class="banner error small" role="alert">{{ socialStore.error }}</p>
        <div v-if="socialStore.status === 'loading'" class="empty"><div class="spinner"></div></div>

        <section v-if="incoming.length" class="panel">
          <h2>Requests <span class="nav-badge alert">{{ incoming.length }}</span></h2>
          <ul class="people-list">
            <li v-for="uid in incoming" :key="uid">
              <PersonLink :uid="uid" />
              <span class="people-actions">
                <button type="button" class="btn small" @click="socialStore.acceptFriend(uid)">Accept</button>
                <button type="button" class="btn ghost small" @click="socialStore.removeFriend(uid)">Decline</button>
              </span>
            </li>
          </ul>
        </section>

        <section class="panel">
          <h2>Your friends <span class="muted small">{{ friends.length }}</span></h2>
          <p v-if="!friends.length" class="muted small">No friends yet. Send a request above or from someone’s page.</p>
          <ul v-else class="people-list">
            <li v-for="uid in friends" :key="uid">
              <PersonLink :uid="uid" />
              <span class="people-actions">
                <router-link v-if="chatLink(uid)" :to="chatLink(uid)" class="btn ghost small">💬 Message</router-link>
                <button v-if="confirmRemove !== uid" type="button" class="btn ghost small" @click="confirmRemove = uid">Remove</button>
                <template v-else>
                  <button type="button" class="btn small danger" @click="remove(uid)">Remove friend</button>
                  <button type="button" class="btn ghost small" @click="confirmRemove = ''">Cancel</button>
                </template>
              </span>
            </li>
          </ul>
        </section>

        <section v-if="outgoing.length" class="panel">
          <h2>Sent requests</h2>
          <ul class="people-list">
            <li v-for="uid in outgoing" :key="uid">
              <PersonLink :uid="uid" />
              <span class="people-actions">
                <span class="muted small">Waiting…</span>
                <button type="button" class="btn ghost small" @click="socialStore.removeFriend(uid)">Cancel</button>
              </span>
            </li>
          </ul>
        </section>

        <section v-if="blocking.length" class="panel">
          <h2>Blocked</h2>
          <p class="muted small">They don’t see your pages or cards in the app, and can’t message you, add you or order from you.</p>
          <ul class="people-list">
            <li v-for="uid in blocking" :key="uid">
              <PersonLink :uid="uid" />
              <span class="people-actions">
                <button type="button" class="btn ghost small" @click="socialStore.unblock(uid)">Unblock</button>
              </span>
            </li>
          </ul>
        </section>
      </template>
    </main>
  </div>
`;
