export default /*html*/`
  <div class="home-welcome">
    <MainHeader
      isHome="true"
    >
      <div class="title">
        <ruby>万灯<rp>(</rp><rt>マンドー</rt><rp>)</rp></ruby>の<PhraseToRuby zoom text="日本語"/>のメモ
      </div>
    </MainHeader>

    <main>
      <section class="hero">
        <p class="eyebrow">ようこそ · Welcome</p>
        <h1>Learning Japanese, one note at a time</h1>
        <p class="lead">
          This corner of my site is where I collect everything I'm picking up
          while learning Japanese: phrases, kanji, grammar notes, and small
          practice tools I've built along the way.
        </p>
      </section>

      <section class="why">
        <h2>Why I'm learning it</h2>
        <p>
          I want to enjoy manga, anime, movies and video games the way they
          were actually made, not through someone else's interpretation. A lot
          gets lost, softened, or changed in translation — jokes, wordplay,
          cultural nuance, sometimes entire lines. Reading and listening in the
          original language means getting the real thing.
        </p>
        <p>
          Kanji is a big part of that. Once you can read it, meanings get
          sharper: a character often carries its own layer of meaning on top
          of the word it's part of, and you start noticing connections between
          words that would otherwise look unrelated. It's less about
          memorizing shapes and more about understanding how the language
          actually thinks.
        </p>
        <p>
          And beyond media, I'd love to be able to hold a real conversation
          with native speakers when I travel — to ask questions, get
          recommendations, and actually connect with people instead of
          pointing at a translation app.
        </p>
      </section>

      <section class="jlpt">
        <h2>About JLPT levels</h2>
        <p>
          You'll see levels like <strong>N5</strong> through <strong>N1</strong>
          scattered around this site (kanji, verbs, topics). They come from the
          <strong>JLPT</strong> (Japanese Language Proficiency Test), the most
          common way to measure Japanese ability:
        </p>
        <ul class="jlpt-list">
          <li><strong>N5</strong> — the basics: simple grammar, everyday phrases, ~100 kanji.</li>
          <li><strong>N4</strong> — a bit more grammar and vocabulary for basic daily conversations.</li>
          <li><strong>N3</strong> — a bridge level, handling everyday situations more naturally.</li>
          <li><strong>N2</strong> — comfortable with most everyday and some business/news Japanese.</li>
          <li><strong>N1</strong> — the highest level: complex, nuanced, academic Japanese.</li>
        </ul>
        <p>
          I'm not studying for the exam itself, but the levels are a handy way
          to sort vocabulary, kanji and grammar by difficulty as I go.
        </p>
      </section>

      <section class="sections">
        <h2>What's in here</h2>
        <p v-if="hasLocked" class="sections-hint">🔒 Some sections unlock as you level up — each card says what it needs.</p>
        <div class="section-grid">
          <LinkCard
            v-for="section in sections" :key="section.to"
            :to="section.to"
            :title="section.title"
            :text="section.text"
            :snapshot="snapshot"
          />
        </div>
      </section>
    </main>
  </div>
`;