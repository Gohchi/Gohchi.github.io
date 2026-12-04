export default /*html*/`
  <main class="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">
    <section v-if="!filtering" class="mb-10 rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-900 to-zinc-950 p-6 md:p-10">
      <h2 class="text-3xl md:text-5xl font-semibold tracking-tight max-w-2xl">That scene! As a sticker.</h2>
      <p class="text-zinc-400 mt-3 max-w-xl">
        {{ facets.show.length }} shows and movies, hand-picked frames. Choose the ones you love and I'll print them for you.
      </p>
      <ol class="mt-6 grid sm:grid-cols-3 gap-3 text-sm">
        <li class="rounded-2xl bg-zinc-900 border border-zinc-800 p-4">
          <span class="text-zinc-500">1.</span> <span class="font-medium">Pick scenes</span>
          <p class="text-zinc-400 mt-1">Tap <span class="rounded-full bg-white text-black px-2 text-xs">+ Add</span> on any frame.</p>
        </li>
        <li class="rounded-2xl bg-zinc-900 border border-zinc-800 p-4">
          <span class="text-zinc-500">2.</span> <span class="font-medium">Review your cart</span>
          <p class="text-zinc-400 mt-1">Set how many of each, or share the selection.</p>
        </li>
        <li class="rounded-2xl bg-zinc-900 border border-zinc-800 p-4">
          <span class="text-zinc-500">3.</span> <span class="font-medium">Send the order</span>
          <p class="text-zinc-400 mt-1">Sign in with Google and follow its status.</p>
        </li>
      </ol>
    </section>

    <ExploreSection
      :images="results"
      :title="query ? 'Results for “' + query + '”' : 'Explore frames'"
      @clear="clearAll"
    >
      <FilterBar
        :facets="facets"
        :modelValue="filters"
        :resultCount="results.length"
        @update:modelValue="setFilters"
      />
    </ExploreSection>
  </main>
`;
