export default /*html*/`
  <div class="person">
    <MainHeader :subtitle="owner ? ownerName : 'Profile'" />

    <main class="page">
      <div v-if="pageStatus === 'loading'" class="empty">
        <div class="spinner"></div>
        <p>Loading the profile…</p>
      </div>

      <div v-else-if="pageStatus === 'notfound'" class="empty">
        <h2>@{{ username }} not found</h2>
        <p>There’s no one with that username.</p>
        <router-link to="/" class="btn ghost">Search again</router-link>
      </div>

      <div v-else-if="pageStatus === 'error'" class="empty" role="alert">
        <p>{{ pageError }}</p>
        <button type="button" class="btn" @click="loadPage">Try again</button>
      </div>

      <div v-else-if="blockedByOwner" class="empty">
        <h2>This page isn’t available</h2>
        <router-link to="/" class="btn ghost">Go home</router-link>
      </div>

      <template v-else>
        <section class="hero person-hero">
          <div class="person-id">
            <span class="person-avatar" aria-hidden="true">{{ initial }}</span>
            <div>
              <p class="eyebrow">Profile · @{{ profile.username }}</p>
              <h1>{{ isMine ? 'My public profile' : ownerName }}</h1>
              <p v-if="isMine" class="muted small">This is what others see. Each section can be public or private.</p>
              <p v-else-if="profile.displayName && profile.displayName !== profile.username" class="muted small">@{{ profile.username }}</p>
            </div>
          </div>
          <div class="action-row">
            <QrShare :url="pageLink" :title="ownerName + ' · profile'" :filename="'optcg-profile-' + profile.username" />
            <VisitTheme :owner-name="ownerName" />
            <router-link v-if="isMine" to="/profile" class="btn ghost small">Edit profile</router-link>
            <PersonActions v-else :uid="owner.uid" :profile="owner.profile" />
          </div>
        </section>

        <p v-if="blockingOwner" class="banner small">You blocked {{ ownerName }}: they don’t see your pages in the app and can’t reach you.</p>

        <p v-if="!isMine && !anyShown" class="empty muted">{{ ownerName }} keeps everything private.</p>
        <div class="person-sections">
          <ProfileSection
            title="📚 Collection"
            v-if="shows('collection')"
            :visibility="visibility.collection" :status="statusOf('collection')"
            :editable="isMine" :busy="saving === 'collection'" @set="setVisibility('collection', $event)"
          >
            <template v-if="collection">
              <p class="person-stats">
                <span><strong>{{ collection.unique }}</strong> cards</span>
                <span><strong>{{ collection.copies }}</strong> copies</span>
                <span><strong>{{ collection.sets }}</strong> sets</span>
                <span><strong>{{ collection.value }}</strong> value</span>
              </p>
              <div v-if="collection.strip.length" class="person-strip">
                <img v-for="card in collection.strip" :key="card.id" :src="card.image" :alt="card.name" :title="card.name" loading="lazy" width="300" height="419" />
              </div>
              <p v-else class="muted small">No cards yet.</p>
              <router-link :to="'/collection/' + profile.username" class="small">Open the collection →</router-link>
            </template>
          </ProfileSection>

          <ProfileSection
            title="🏷️ For sale & trade"
            v-if="shows('sale')"
            :visibility="visibility.sale" :status="statusOf('sale')"
            :editable="isMine" :busy="saving === 'sale'" @set="setVisibility('sale', $event)"
            private-note="Only you see it, and your listings leave the Market."
          >
            <template v-if="sale">
              <p class="person-stats">
                <span><strong>{{ sale.listings }}</strong> cards</span>
                <span><strong>{{ sale.copies }}</strong> copies</span>
                <span v-if="sale.trade"><strong>{{ sale.trade }}</strong> for trade</span>
                <span v-if="sale.groups"><strong>{{ sale.groups }}</strong> {{ sale.groups === 1 ? 'group' : 'groups' }}</span>
              </p>
              <div v-if="sale.strip.length" class="person-strip">
                <img v-for="card in sale.strip" :key="card.id" :src="card.image" :alt="card.name" :title="card.name" loading="lazy" width="300" height="419" />
              </div>
              <p v-else class="muted small">Nothing listed right now.</p>
              <router-link :to="'/sale/' + profile.username" class="small">See the cards for sale & trade →</router-link>
            </template>
          </ProfileSection>

          <ProfileSection
            title="🔎 Wanted"
            v-if="shows('wanted')"
            :visibility="visibility.wanted" :status="statusOf('wanted')"
            :editable="isMine" :busy="saving === 'wanted'" @set="setVisibility('wanted', $event)"
            private-note="Only you see it, and sellers don’t see your demand."
          >
            <template v-if="wanted">
              <p class="person-stats">
                <span><strong>{{ wanted.lists.length }}</strong> {{ wanted.lists.length === 1 ? 'list' : 'lists' }}</span>
                <span><strong>{{ wanted.cards }}</strong> cards</span>
                <span v-if="wanted.available"><strong class="ok">{{ wanted.available }}</strong> for sale by others</span>
              </p>
              <div v-if="wanted.strip.length" class="person-strip">
                <img v-for="card in wanted.strip" :key="card.id" :src="card.image" :alt="card.name" :title="card.name" loading="lazy" width="300" height="419" />
              </div>
              <p v-else class="muted small">Not looking for anything right now.</p>
              <p v-if="wanted.lists.length" class="person-links">
                <router-link v-for="list in wanted.lists" :key="list.id" :to="'/wanted/' + profile.username + '/' + list.id" class="tag">{{ list.name }} · {{ list.cards.length }}</router-link>
              </p>
              <router-link :to="'/wanted/' + profile.username" class="small">See every list →</router-link>
            </template>
          </ProfileSection>

          <ProfileSection
            title="🤝 Friends"
            v-if="shows('friends')"
            :visibility="visibility.friends" :status="statusOf('friends')"
            :editable="isMine" :busy="saving === 'friends'" @set="setVisibility('friends', $event)"
          >
            <template v-if="friends">
              <p class="person-stats"><span><strong>{{ friends.length }}</strong> {{ friends.length === 1 ? 'friend' : 'friends' }}</span></p>
              <ul v-if="friends.length" class="person-friends">
                <li v-for="friend in friends" :key="friend.uid">
                  <router-link :to="'/profile/' + friend.username">
                    <span class="person-avatar small" aria-hidden="true">{{ (friend.displayName || friend.username).charAt(0).toUpperCase() }}</span>
                    {{ friend.displayName || '@' + friend.username }}
                  </router-link>
                </li>
              </ul>
              <p v-else class="muted small">{{ isMine ? 'No friends yet.' : 'No friends to show.' }}</p>
              <router-link v-if="isMine" to="/friends" class="small">Manage friends →</router-link>
            </template>
          </ProfileSection>
        </div>
      </template>
    </main>

    <footer class="page-footer">
      Card data and images from <a href="https://optcgapi.com/" target="_blank" rel="noopener">OPTCG API</a>.
      One Piece Card Game © Eiichiro Oda / Shueisha, Toei Animation, Bandai.
    </footer>
  </div>
`;
