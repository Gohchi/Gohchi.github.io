export default /*html*/`
  <main class="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">
    <section v-if="scene" class="grid lg:grid-cols-[1.6fr_0.9fr] gap-6">
      <HeroScene :scene="scene" :prevId="prevId" :nextId="nextId" />
      <aside>
        <RelatedPanel :related="related" />
      </aside>
    </section>

    <section v-else class="rounded-3xl border border-zinc-800 bg-zinc-900 p-10 text-center">
      <h2 class="text-2xl font-semibold">Scene not found</h2>
      <p class="text-zinc-400 mt-2">It may have been removed from the gallery.</p>
      <router-link :to="{ name: 'home' }" class="inline-block mt-5 rounded-xl bg-white text-black px-4 py-2 text-sm font-medium">
        Browse all scenes
      </router-link>
    </section>
  </main>
`;
