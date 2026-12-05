export default /*html*/`
  <div class="chats">
    <MainHeader subtitle="Chats" />

    <main class="page">
      <div v-if="authStore.status === 'checking'" class="empty"><div class="spinner"></div></div>

      <div v-else-if="!authStore.uid" class="empty">
        <h2>Sign in to chat with other collectors</h2>
        <button type="button" class="btn" :disabled="authStore.status !== ''" @click="authStore.signIn()">Sign in with Google</button>
      </div>

      <div v-else class="chat-layout" :class="{ 'has-open': !!username }">
        <aside class="chat-list panel" aria-label="Chats">
          <h2>Chats</h2>
          <p v-if="socialStore.error && !username" class="banner error small" role="alert">{{ socialStore.error }}</p>
          <div v-if="socialStore.status === 'loading'" class="empty"><div class="spinner"></div></div>
          <p v-else-if="!rows.length" class="muted small">
            No chats yet. Open someone’s page and use “Message”, or write to a
            <router-link to="/friends">friend</router-link>.
          </p>
          <ul v-else class="chat-people">
            <li v-for="row in rows" :key="row.chat.id">
              <router-link :to="row.link" class="chat-person" :class="{ on: row.uid === openUid, unread: row.unread }">
                <span class="chat-person-name">
                  {{ row.name }}
                  <span v-if="row.unread" class="nav-badge alert" aria-label="unread">•</span>
                </span>
                <span class="chat-person-last muted small">
                  <template v-if="row.blocking">Blocked</template>
                  <template v-else>{{ row.mine ? 'You: ' : '' }}{{ row.chat.lastText || '…' }}</template>
                </span>
                <span class="chat-person-time muted small">{{ when(row.chat.lastMessageAt) }}</span>
              </router-link>
            </li>
          </ul>
        </aside>

        <section class="chat-main panel" :aria-label="openName ? 'Chat with ' + openName : 'Chat'">
          <template v-if="username">
            <header class="chat-head">
              <router-link to="/chats" class="chat-back btn ghost small" aria-label="Back to the chats">←</router-link>
              <div class="chat-head-name">
                <h2>{{ openName || '@' + username }}</h2>
                <router-link v-if="openProfile" :to="'/sale/' + openProfile.username" class="small">@{{ openProfile.username }} · cards for sale →</router-link>
              </div>
              <PersonActions v-if="openUid" :uid="openUid" :profile="openProfile" in-chat />
            </header>

            <div v-if="lookup === 'loading'" class="empty"><div class="spinner"></div></div>
            <div v-else-if="lookup === 'notfound'" class="empty"><p>@{{ username }} not found.</p></div>
            <div v-else-if="lookup === 'self'" class="empty"><p>That’s you.</p></div>
            <div v-else-if="lookup === 'blocked-by'" class="empty"><p>This chat isn’t available.</p></div>
            <ChatThread v-else-if="openUid" :uid="openUid" />
          </template>
          <div v-else class="empty chat-pick">
            <p>Pick a chat on the left, or start one from someone’s page.</p>
          </div>
        </section>
      </div>
    </main>
  </div>
`;
