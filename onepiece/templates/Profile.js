export default /*html*/`
  <div class="profile">
    <MainHeader subtitle="Profile" />

    <main class="page narrow">
      <div v-if="authStore.status === 'checking' || (authStore.uid && profileStore.status === 'loading')" class="empty">
        <div class="spinner"></div>
        <p>Loading your profile…</p>
      </div>

      <div v-else-if="!authStore.uid" class="empty">
        <h2>Sign in to set up your profile</h2>
        <button type="button" class="btn" :disabled="authStore.status !== ''" @click="authStore.signIn()">Sign in with Google</button>
      </div>

      <template v-else>
        <section class="hero stacked">
          <p class="eyebrow">Profile</p>
          <h1>{{ current ? (current.displayName || '@' + current.username) : 'Set up your profile' }}</h1>
          <p class="muted small">Signed in as {{ authStore.user.email }}</p>
        </section>

        <form class="panel" @submit.prevent="save" novalidate>
          <label class="field">
            <span>Username</span>
            <div class="prefixed">
              <span class="prefix">/sale/</span>
              <input
                v-model="form.username"
                type="text"
                maxlength="20"
                autocomplete="off"
                autocapitalize="none"
                spellcheck="false"
                placeholder="mando"
                aria-describedby="username-help"
                required
              />
            </div>
            <span id="username-help" class="help" :class="{ error: formatError || availability === 'taken', ok: availability === 'free' }" aria-live="polite">
              <template v-if="formatError">{{ formatError }}</template>
              <template v-else-if="availability === 'checking'">Checking…</template>
              <template v-else-if="availability === 'free'">@{{ username }} is available.</template>
              <template v-else-if="availability === 'taken'">@{{ username }} is already taken.</template>
              <template v-else-if="availability === 'error'">Could not check right now.</template>
              <template v-else>3–20 lowercase letters, numbers, “-” or “_”. It’s your public link.</template>
            </span>
          </label>

          <label class="field">
            <span>Display name</span>
            <input v-model="form.displayName" type="text" :maxlength="displayNameMax" placeholder="e.g. Mando" />
            <span class="help">Shown on your pages and to the people you trade with.</span>
          </label>

          <p v-if="current && current.username !== username && !formatError" class="banner small">
            Changing your username changes your public links. The old ones stop working.
          </p>

          <div class="action-row start">
            <button type="submit" class="btn" :disabled="!canSave">{{ saving ? 'Saving…' : 'Save profile' }}</button>
            <span v-if="message" class="ok small" role="status">{{ message }}</span>
          </div>
          <p v-if="error" class="error small" role="alert">{{ error }}</p>
        </form>

        <section v-if="current" class="panel">
          <h2>Your public pages</h2>
          <ul class="link-list">
            <li>
              <router-link :to="'/sale/' + current.username">Cards for sale</router-link>
              <code>{{ link('sale') }}</code>
              <QrShare :url="link('sale')" title="My cards for sale" :filename="'optcg-sale-' + current.username" />
            </li>
            <li>
              <router-link :to="'/collection/' + current.username">Collection</router-link>
              <code>{{ link('collection') }}</code>
              <QrShare :url="link('collection')" title="My collection" :filename="'optcg-collection-' + current.username" />
            </li>
            <li>
              <router-link :to="'/wanted/' + current.username">Wanted</router-link>
              <code>{{ link('wanted') }}</code>
              <QrShare :url="link('wanted')" title="Cards I’m looking for" :filename="'optcg-wanted-' + current.username" />
            </li>
          </ul>
        </section>
      </template>

      <section v-if="authStore.uid && current" class="panel">
        <h2>Messages</h2>
        <fieldset class="chat-from">
          <legend class="muted small">Who can message me</legend>
          <label class="radio-row">
            <input type="radio" name="chat-from" value="everyone" :checked="current.chatFrom !== 'friends'" :disabled="savingChat" @change="saveChatFrom('everyone')" />
            <span><strong>Everyone</strong> <span class="muted small">Any signed-in collector, except people you blocked.</span></span>
          </label>
          <label class="radio-row">
            <input type="radio" name="chat-from" value="friends" :checked="current.chatFrom === 'friends'" :disabled="savingChat" @change="saveChatFrom('friends')" />
            <span><strong>Friends only</strong> <span class="muted small">Chats with others stay readable, but they can’t write anymore.</span></span>
          </label>
        </fieldset>
        <p v-if="chatMessage" class="small" :class="chatOk ? 'ok' : 'error'" role="status">{{ chatMessage }}</p>
        <p class="small"><router-link to="/friends">Friends and blocked people →</router-link></p>
      </section>

      <section v-if="authStore.status !== 'checking'" class="panel">
        <h2>Theme</h2>
        <p class="muted small">
          Visitors of your public pages see them in this theme too (they can switch it).
          Every theme except Dark and Light turns the pages into manga panels and your “Wanted” lists into wanted posters.
        </p>
        <ThemePicker />
      </section>
    </main>
  </div>
`;
