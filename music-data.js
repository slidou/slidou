// ── Data Musique ──
const musicData = {
  "Lupe Fiasco": [
    { title: "Samurai", note: 5, cover: "music/samurai.webp", link: "https://rateyourmusic.com/release/album/lupe-fiasco/samurai/", tags: ["réécoute"] },
  ],
  "Nitsua": [
    { title: "Safety in the Sun", note: 3.5, cover: "music/safetyinthesun.webp", link: "https://rateyourmusic.com/release/album/nitsua/safety-in-the-sun/" },
  ],
  "slayr": [
    { title: "Half Blood (BloodLuxe)", note: 3.5, cover: "music/halfblood.webp", link: "https://rateyourmusic.com/release/mixtape/slayr/half-blood-bloodluxe/", format: "mixtape" },
  ],
  "Luidji": [
    { title: "Tristesse Business : Saison 1", note: 5, cover: "music/tristessebusiness.webp", link: "https://rateyourmusic.com/release/album/luidji/tristesse-business-saison-1/", tags: ["réécoute"] },
  ],
  "Makala": [
    { title: "YAMOTO", note: 4.5, cover: "music/yamoto.webp", link: "https://rateyourmusic.com/release/album/makala/yamoto/", tags: ["réécoute"] },
    { title: "Radio Suicide", note: 3, cover: "music/radiosuicide.webp", link: "https://rateyourmusic.com/release/album/makala/radio-suicide/" },
    { title: "Saïgon", note: 3.5, cover: "music/saïgon.webp", link: "https://rateyourmusic.com/release/single/makala/saigon/", format: "single", tags: ["réécoute"] },
  ],
  "Nujabes": [
    { title: "Luv(sic) Hexalogy", note: 5, cover: "music/luvsichexalogy.webp", link: "https://rateyourmusic.com/release/comp/nujabes-feat-shing02/luv_sic-hexalogy/", tags: ["réécoute","archived"] },
  ],
  "potsu [completed]": [
    { title: "Just Friends", note: 5, cover: "music/justfriends.webp", link: "https://rateyourmusic.com/release/album/potsu/just-friends/", tags: ["réécoute","archived"] },
    { title: "Ivy League", note: 4.5, cover: "music/ivyleague.webp", link: "https://rateyourmusic.com/release/album/potsu/ivy-league/", tags: ["réécoute","archived"] },
    { title: "Reaching for a Star", note: 4, cover: "music/rfas.webp", link: "https://rateyourmusic.com/release/album/potsu/reaching-for-a-star/", tags: ["réécoute","archived"] },
    { title: "Star-Crossed", note: 4.5, cover: "music/starcrossed.webp", link: "https://rateyourmusic.com/release/album/potsu/star-crossed/", tags: ["réécoute","archived"] },
    { title: "Camera Roll", note: 2.5, cover: "music/cameraroll.webp", link: "https://rateyourmusic.com/release/album/potsu/camera-roll/", tags: ["réécoute","archived"] },
    { title: "Neon Tokyo // ?????", note: 3.5, cover: "music/neontokyo.webp", link: "https://rateyourmusic.com/release/single/potsu/neon-tokyo-/", format: "single" },
    { title: "i'm closing my eyes", note: 3.5, cover: "music/imclosingeyes.webp", link: "https://rateyourmusic.com/release/single/potsu/im-closing-my-eyes/", format: "single" },
    { title: "[oops]", note: 3.5, cover: "music/oops.webp", link: "https://rateyourmusic.com/release/single/potsu/_oops/", format: "single" },
    { title: "another.wun", note: 3.5, cover: "music/anotherwun.webp", link: "https://rateyourmusic.com/release/single/potsu/another_wun/", format: "single" },
    { title: "moonglow", note: 3.5, cover: "music/moonglow.webp", link: "https://rateyourmusic.com/release/single/potsu/moonglow/", format: "single", tags: ["réécoute","archived"] },
    { title: "breakfast", note: 4, cover: "music/breakfast.webp", link: "https://rateyourmusic.com/release/single/potsu/breakfast/", format: "single", tags: ["réécoute"] },
    { title: "homeshook", note: 3.5, cover: "music/homeshook.webp", link: "https://rateyourmusic.com/release/single/potsu/homeshook/", format: "single" },
    { title: "fall apart", note: 5, cover: "music/fallapart.webp", link: "https://rateyourmusic.com/release/single/potsu/fall-apart/", format: "single", tags: ["réécoute"] },
    { title: "It's Raining", note: 4, cover: "music/raining.webp", link: "https://rateyourmusic.com/release/single/masked-man-potsu/its-raining/", format: "single", tags: ["réécoute"] },
    { title: "drive by", note: 3, cover: "music/driveby.webp", link: "https://rateyourmusic.com/release/single/potsu/drive-by/", format: "single", tags: ["réécoute"] },
    { title: "runaway", note: 3.5, cover: "music/runaway.webp", link: "https://rateyourmusic.com/release/single/potsu/runaway/", format: "single", tags: ["réécoute"] },
    { title: "sidewalk safari", note: 3.5, cover: "music/sidewalksafari.webp", link: "https://rateyourmusic.com/release/ep/potsu-tenpo/sidewalk-safari/", format: "ep", tags: ["réécoute"] },
    { title: "Reflection", note: 2.5, cover: "music/reflection.webp", link: "https://rateyourmusic.com/release/single/sweeney-potsu/reflection/", format: "single" },
    { title: "Haunt Me", note: 3, cover: "music/hauntme.webp", link: "https://rateyourmusic.com/release/single/ben-beal-potsu/haunt-me/", format: "single", tags: ["réécoute"] },
    { title: "i'll be okay", note: 4, cover: "music/illbeokay.webp", link: "https://rateyourmusic.com/release/single/potsu/ill-be-okay/", format: "single", tags: ["réécoute"] },
    { title: "Fallen", note: 3.5, cover: "music/fallen.webp", link: "https://rateyourmusic.com/release/single/potsu-rav/fallen/", format: "single", tags: ["réécoute"] },
    { title: "me when i watch bluey", note: 2, cover: "music/bluey.webp", link: "https://rateyourmusic.com/release/ep/potsu/me-when-i-watch-bluey/", format: "ep" },
    { title: "make you feel", note: 2, cover: "music/makeyoufeel.webp", link: "https://rateyourmusic.com/release/single/potsu-danny-p/make-you-feel/", format: "single" },
    { title: "have u seen my dog", note: 1.5, cover: "music/haveuseenmydog.webp", link: "https://rateyourmusic.com/release/single/potsu/have-u-seen-my-dog/", format: "single" },
    { title: "lovesick", note: 3.5, cover: "music/lovesick.webp", link: "https://rateyourmusic.com/release/single/potsu/lovesick/", format: "single", tags: ["réécoute"] },
    { title: "Silent Dialogue", note: 3, cover: "music/silentdialogue.webp", link: "https://rateyourmusic.com/release/album/potsu/silent-dialogue/" },
    { title: "Cat Naps", note: 3.5, cover: "music/catnaps.webp", link: "https://rateyourmusic.com/release/album/potsu/cat-naps/" },
    { title: "Moon Beams", note: 3, cover: "music/moonbeams.webp", link: "https://rateyourmusic.com/release/album/potsu/moon-beams/" },
  ],
  "Kekra": [
    { title: "Kekra", note: 4, cover: "music/kekra.webp", link: "https://rateyourmusic.com/release/album/kekra/kekra/", tags: ["réécoute"] },
    { title: "Vréel 3", note: 3.5, cover: "music/vréel3.webp", link: "https://rateyourmusic.com/release/album/kekra/vreel-3/" },
    { title: "Stratos", note: 3, cover: "music/stratos.webp", link: "https://rateyourmusic.com/release/album/kekra/stratos/", tags: ["réécoute"] },
  ],
  "aupinard": [
    { title: "spleen. social club", note: 3, cover: "music/spleensocialclub.PNG", link: "https://rateyourmusic.com/release/album/aupinard/spleen-social-club/" },
    { title: "Pluie, montagnes et soleil", note: 3.5, cover: "music/pluiemontagnessoleil.webp", link: "https://rateyourmusic.com/release/album/aupinard/pluie-montagnes-et-soleil/" },
  ],
  "Ino Casablanca": [
    { title: "Extasia", note: 4, cover: "music/extasia.webp", link: "https://rateyourmusic.com/release/mixtape/ino-casablanca/extasia/", format: "mixtape", tags: ["réécoute"] },
    { title: "Tamara", note: 3, cover: "music/tamara.webp", link: "https://rateyourmusic.com/release/mixtape/ino-casablanca/tamara/", format: "mixtape" },
    { title: "EXTASIAAAAA", note: 3.5, cover: "music/EXTASIAAAAA.webp", link: "https://rateyourmusic.com/release/album/ino-casablanca/extasiaaaaa/", tags: ["bought"] },
  ],
  "Mac Miller": [
    { title: "Circles", note: 5, cover: "music/circles.webp", link: "https://rateyourmusic.com/release/album/mac-miller/circles/", tags: ["réécoute","bought"] },
    { title: "Balloonerism", note: 3, cover: "music/balloonerism.webp", link: "https://rateyourmusic.com/release/album/mac-miller/balloonerism/" },
    { title: "The Divine Feminine", note: 3.5, cover: "music/divinefeminine.webp", link: "https://rateyourmusic.com/release/album/mac-miller/the-divine-feminine/" },
  ],
  "Drake": [
    { title: "Iceman", note: 1, cover: "music/iceman.webp", link: "https://rateyourmusic.com/release/album/drake/iceman/" },
    { title: "Maid of Honour", note: 1, cover: "music/maidofhonour.webp", link: "https://rateyourmusic.com/release/album/drake/maid-of-honour/" },
    { title: "Habibti", note: 1, cover: "music/habibti.webp", link: "https://rateyourmusic.com/release/album/drake/habibti/" },
    { title: "Certified Lover Boy", note: 3.5, cover: "music/clb.webp", link: "https://rateyourmusic.com/release/album/drake/certified-lover-boy/" },
    { title: "Her Loss", note: 3, cover: "music/herloss.webp", link: "https://rateyourmusic.com/release/album/drake-21-savage/her-loss/", tags: ["réécoute"] },
  ],
  "Hiroshi Suzuki": [
    { title: "キャット", note: 3, cover: "music/キャット.webp", link: "https://rateyourmusic.com/release/album/%E9%88%B4%E6%9C%A8%E5%BC%98/%E3%82%AD%E3%83%A3%E3%83%83%E3%83%88/" },
  ],
  "Ateyaba": [
    { title: "Ateyaba", note: 3.5, cover: "music/ateyaba.webp", link: "https://rateyourmusic.com/release/album/joke/ateyaba/" },
    { title: "Delorean Music", note: 4, cover: "music/delorean.webp", link: "https://rateyourmusic.com/release/ep/joke/delorean-music/", format: "ep" },
  ],
  "RADWIMPS": [
    { title: "Keitaidenwa", note: 3.5, cover: "music/keitaidenwa.webp", link: "https://rateyourmusic.com/release/single/radwimps/%E6%90%BA%E5%B8%AF%E9%9B%BB%E8%A9%B1-keitaidenwa/", format: "single" },
  ],
  "Charli XCX": [
    { title: "Brat", note: 3.5, cover: "music/brat.webp", link: "https://rateyourmusic.com/release/album/charli-xcx/brat/" },
  ],
  "Metro Boomin": [
    { title: "Heroes & Villains", note: 4.5, cover: "music/heroesvillains.webp", link: "https://rateyourmusic.com/release/album/metro-boomin/heroes-and-villains/", tags: ["réécoute"] },
    { title: "Metro Boomin Presents Spider-Man: Across the Spider-Verse", note: 3.5, cover: "music/spiderman.webp", link: "https://rateyourmusic.com/release/album/metro-boomin/metro-boomin-presents-spider-man-across-the-spider-verse/" },
  ],
  "LinLin": [
    { title: "Disco Inferno", note: 3, cover: "music/discoinferno.webp", link: "https://rateyourmusic.com/release/album/linlin/disco-inferno/" },
  ],
  "Hamza": [
    { title: "PUBLIC ENEMY", note: 2.5, cover: "music/publicenemy.jpg", link: "https://rateyourmusic.com/release/ep/hamza/public-enemy/", format: "ep" },
    { title: "1994", note: 4, cover: "music/1994.webp", link: "https://rateyourmusic.com/release/mixtape/hamza/1994/", format: "mixtape", tags: ["réécoute"] },
  ],
  "Josman [completed]": [
    { title: "HHHH²", note: 2.5, cover: "music/hhhh².jpg", link: "https://rateyourmusic.com/release/album/josman/hhhh2/" },
    { title: "000$", note: 4.5, cover: "music/000$.webp", link: "https://rateyourmusic.com/release/mixtape/josman/000/", format: "mixtape", tags: ["réécoute"] },
    { title: "J.O.$", note: 4, cover: "music/J.O.$.webp", link: "https://rateyourmusic.com/release/album/josman/j_o/", tags: ["réécoute"] },
    { title: "M.A.N (Black Roses & Lost Feelings)", note: 3.5, cover: "music/M.A.N.webp", link: "https://rateyourmusic.com/release/album/josman/m_a_n-black-roses-and-lost-feelings/", tags: ["réécoute","bought"] },
    { title: "Matrix", note: 3.5, cover: "music/matrix.webp", link: "https://rateyourmusic.com/release/mixtape/josman/matrix/", format: "mixtape", tags: ["réécoute"] },
    { title: "Split", note: 3.5, cover: "music/split.webp", link: "https://rateyourmusic.com/release/album/josman/split/", tags: ["réécoute"] },
    { title: "J.000.$", note: 3.5, cover: "music/j000.webp", link: "https://rateyourmusic.com/release/mixtape/josman/j_000/", format: "mixtape", tags: ["réécoute"] },
    { title: "Armistice", note: 2.5, cover: "music/armistice.webp", link: "https://rateyourmusic.com/release/single/josman/armistice/", format: "single", tags: ["réécoute"] },
    { title: "Memento Mori", note: 3, cover: "music/mementomori.webp", link: "https://rateyourmusic.com/release/mixtape/josman/memento-mori/", format: "mixtape" },
    { title: "F*cked Up 4", note: 4, cover: "music/fuckedup4.webp", link: "https://rateyourmusic.com/release/single/josman/f_cked-up-4/", format: "single", tags: ["réécoute"] },
    { title: "Loto", note: 4.5, cover: "music/loto.webp", link: "https://rateyourmusic.com/release/single/josman/loto/", format: "single", tags: ["réécoute"] },
    { title: "Tulum, México", note: 3.5, cover: "music/tulum.webp", link: "https://rateyourmusic.com/release/single/josman-sofiane-pamart/tulum-mexico/", format: "single", tags: ["réécoute"] },
    { title: "MYSTR J.O.$.", note: 3.5, cover: "music/mystrjos.webp", link: "https://rateyourmusic.com/release/ep/josman/mystr-j_o/", format: "ep", tags: ["réécoute"] },
    { title: "J’allume", note: 2.5, cover: "music/jallume.webp", link: "https://rateyourmusic.com/release/single/josman/j%E2%80%99allume/", format: "single", tags: ["réécoute"] },
    { title: "Petite Bulle", note: 3.5, cover: "music/petitebulle.webp", link: "https://rateyourmusic.com/release/single/josman/petite-bulle/", format: "single", tags: ["réécoute"] },
    { title: "Bambi", note: 4, cover: "music/bambi.webp", link: "https://rateyourmusic.com/release/single/josman/bambi/", format: "single", tags: ["réécoute"] },
    { title: "Factice / Feu.Bi", note: 3.5, cover: "music/factice.webp", link: "https://rateyourmusic.com/release/single/josman/factice-feu_bi/", format: "single", tags: ["réécoute"] },
    { title: "V&V", note: 3.5, cover: "music/V&V.webp", link: "https://rateyourmusic.com/release/single/josman/vandv/", format: "single", tags: ["réécoute"] },
    { title: "WOW", note: 3.5, cover: "music/wow.webp", link: "https://rateyourmusic.com/release/single/josman/wow/", format: "single", tags: ["réécoute"] },
    { title: "HHHH", note: 3, cover: "music/hhhh.webp", link: "https://rateyourmusic.com/release/ep/josman/hhhh/", format: "ep" },
    { title: "Echecs positifs", note: 2.5, cover: "music/echecspositifs.webp", link: "https://rateyourmusic.com/release/mixtape/josman/echecs-positifs/", format: "mixtape" },
    { title: "DOM PERIGNON CRYING", note: 3, cover: "music/domperignon.webp", link: "https://rateyourmusic.com/release/album/josman/dom-perignon-crying/", tags: ["réécoute"] },
  ],
  "Krisy [completed]": [
    { title: "Edward Risky", note: 3.5, cover: "music/edwardrisky.jpg", link: "https://rateyourmusic.com/release/album/krisy/edward-risky/" },
    { title: "Paradis d'amour", note: 4, cover: "music/paradisdamour.webp", link: "https://rateyourmusic.com/release/album/krisy/paradis-damour/", tags: ["réécoute"] },
    { title: "Euphoria", note: 3.5, cover: "music/euphoria.webp", link: "https://rateyourmusic.com/release/album/krisy/euphoria/", tags: ["réécoute"] },
    { title: "tu sais", note: 3, cover: "music/tusais.webp", link: "https://rateyourmusic.com/release/single/krisy-alpha-wann/tu-sais/", format: "single", tags: ["réécoute"] },
    { title: "ENTRE VOUS ET MOI... FROM BXL...", note: 2.5, cover: "music/bxl.webp", link: "https://rateyourmusic.com/release/single/krisy/entre-vous-et-moi-from-bxl/", format: "single" },
    { title: "Hors de ma vue", note: 3.5, cover: "music/horsdemavue.webp", link: "https://rateyourmusic.com/release/single/krisy/hors-de-ma-vue/", format: "single", tags: ["réécoute"] },
    { title: "Menthe à l'eau", note: 2.5, cover: "music/menthealeau.webp", link: "https://rateyourmusic.com/release/ep/krisy/menthe-a-leau/", format: "ep" },
    { title: "Parmi vous", note: 2.5, cover: "music/parmivous.png", link: "https://rateyourmusic.com/release/ep/krisy/parmis-vous/", format: "ep" },
  ],
  "mage tears": [
    { title: "cats in the cold", note: 3, cover: "music/catsinthecold.webp", link: "https://rateyourmusic.com/release/album/mage-tears/cats-in-the-cold/" },
  ],
  "Playboi Carti": [
    { title: "Whole Lotta Red", note: 4, cover: "music/wholelottared.webp", link: "https://rateyourmusic.com/release/album/playboi-carti/whole-lotta-red/", tags: ["réécoute","bought"] },
    { title: "Music", note: 3, cover: "music/music.webp", link: "https://rateyourmusic.com/release/album/playboi-carti/music/", tags: ["réécoute"] },
    { title: "Playboi Carti", note: 2.5, cover: "music/playcar.webp", link: "https://rateyourmusic.com/release/mixtape/playboi-carti/playboi-carti/", format: "mixtape" },
    { title: "Die Lit", note: 3.5, cover: "music/dielit.webp", link: "https://rateyourmusic.com/release/album/playboi-carti/die-lit/" },
  ],
  "Future": [
    { title: "The Real Me", note: 2, cover: "music/therealme.webp", link: "https://rateyourmusic.com/release/album/future/the-real-me/" },
    { title: "Future Hndrxx Presents: The WIZRD", note: 3, cover: "music/hndrxx.webp", link: "https://rateyourmusic.com/release/album/future/future-hndrxx-presents-the-wizrd/" },
    { title: "Ya Hit", note: 3, cover: "music/yahit.webp", link: "https://rateyourmusic.com/release/single/future/ya-hit/", format: "single", tags: ["réécoute"] },
    { title: "We Still Don't Trust You", note: 2, cover: "music/wsdtu.webp", link: "https://rateyourmusic.com/release/album/future-and-metro-boomin/we-still-dont-trust-you/" },
  ],
  "Nirvana": [
    { title: "Nevermind", note: 2.5, cover: "music/nevermind.webp", link: "https://rateyourmusic.com/release/album/nirvana/nevermind/" },
  ],
  "Clairo": [
    { title: "Charm", note: 3, cover: "music/charm.webp", link: "https://rateyourmusic.com/release/album/clairo/charm/", tags: ["réécoute"] },
  ],
  "C418": [
    { title: "Minecraft: Volume Alpha", note: 5, cover: "music/minecraft.webp", link: "https://rateyourmusic.com/release/album/c418/minecraft-volume-alpha/", tags: ["réécoute"] },
  ],
  "Kanye West": [
    { title: "Graduation", note: 4, cover: "music/graduation.webp", link: "https://rateyourmusic.com/release/album/kanye-west/graduation/" },
  ],
  "Dosseh": [
    { title: "Yuri", note: 4, cover: "music/yuri.webp", link: "https://rateyourmusic.com/release/album/dosseh/yuri/" },
  ],
  "Lil Tecca": [
    { title: "DOPAMINE", note: 3, cover: "music/dopamine.webp", link: "https://rateyourmusic.com/release/album/lil-tecca/dopamine/", tags: ["réécoute"] },
  ],
  "Damso": [
    { title: "Batterie faible", note: 5, cover: "music/batteriefaible.webp", link: "https://rateyourmusic.com/release/album/damso/batterie-faible/", tags: ["réécoute","archived","bought"] },
    { title: "Ipséité", note: 4.5, cover: "music/ipséité.webp", link: "https://rateyourmusic.com/release/album/damso/ipseite/", tags: ["réécoute","archived","bought"] },
  ],
  "Stan Getz": [
    { title: "Jazz Samba Encore!", note: 4, cover: "music/jazzsambaencore.webp", link: "https://rateyourmusic.com/release/album/stan-getz-luiz-bonfa/jazz-samba-encore/" },
    { title: "Getz / Gilberto", note: 5, cover: "music/getz.webp", link: "https://rateyourmusic.com/release/album/stan-getz-and-joao-gilberto-featuring-antonio-carlos-jobim/getz-gilberto/", tags: ["réécoute","bought"] },
  ],
  "Ken Carson": [
    { title: "A Great Chaos", note: 3.5, cover: "music/agreatchaos.webp", link: "https://rateyourmusic.com/release/album/ken-carson/a-great-chaos/", tags: ["réécoute"] },
    { title: "Xperiment", note: 3, cover: "music/xperiment.webp", link: "https://rateyourmusic.com/release/album/ken-carson/xperiment/" }
  ],
  "Halsey": [
    { title: "The Great Impersonator", note: 1, cover: "music/greatimpersonator.webp", link: "https://rateyourmusic.com/release/album/halsey/the-great-impersonator/" },
  ],
  "Baby Keem": [
    { title: "The Melodic Blue", note: 2, cover: "music/themelodicblue.webp", link: "https://rateyourmusic.com/release/album/baby-keem/the-melodic-blue/" },
  ],
  "JPEGMAFIA": [
    { title: "I Lay Down My Life for You", note: 3.5, cover: "music/ilaydown.webp", link: "https://rateyourmusic.com/release/album/jpegmafia/i-lay-down-my-life-for-you/" },
    { title: "Scaring the Hoes", note: 3.5, cover: "music/hoes.webp", link: "https://rateyourmusic.com/release/album/jpegmafia-danny-brown/scaring-the-hoes/", tags: ["réécoute"] },
  ],
  "Siboy": [
    { title: "Mula", note: 4.5, cover: "music/mula.webp", link: "https://rateyourmusic.com/release/single/siboy/mula/", format: "single" },
  ],
  "Radiohead": [
    { title: "In Rainbows", note: 3, cover: "music/inrainbows.webp", link: "https://rateyourmusic.com/release/album/radiohead/in-rainbows/" },
  ],
  "Népal [completed]": [
    { title: "444 nuits", note: 4, cover: "music/444.webp", link: "https://rateyourmusic.com/release/ep/nepal/444-nuits/", format: "ep" },
    { title: "445e nuit", note: 3, cover: "music/445.webp", link: "https://rateyourmusic.com/release/ep/nepal/445e-nuit/", format: "ep" },
    { title: "Cheddar", note: 4, cover: "music/cheddar.webp", link: "https://rateyourmusic.com/release/single/nepal/cheddar/", format: "single", tags: ["réécoute"] },
    { title: "Coach K", note: 3, cover: "music/coachk.webp", link: "https://rateyourmusic.com/release/single/nepal/coach-k/", format: "single" },
    { title: "Même Vie", note: 2.5, cover: "music/memevie.webp", link: "https://rateyourmusic.com/release/single/nepal/meme-vie/", format: "single" },
    { title: "KKSHISENSE8", note: 3.5, cover: "music/kks.webp", link: "https://rateyourmusic.com/release/ep/nepal/kkshisense8/", format: "ep" },
    { title: "Benji", note: 3, cover: "music/benji.webp", link: "https://rateyourmusic.com/release/single/nepal/benji/", format: "single" },
    { title: "Dans le Fond", note: 3, cover: "music/danslefond.webp", link: "https://rateyourmusic.com/release/single/nepal/dans-le-fond/", format: "single" },
    { title: "Là-bas", note: 2.5, cover: "music/labas.webp", link: "https://rateyourmusic.com/release/single/nepal/la-bas/", format: "single" },
    { title: "Abras (10 Bands Freestyle)", note: 3, cover: "music/abras.webp", link: "https://rateyourmusic.com/release/single/nepal/abras-10-bands-freestyle/", format: "single" },
    { title: "66 Mesures", note: 4, cover: "music/66.webp", link: "https://rateyourmusic.com/release/single/nepal/66-mesures/", format: "single", tags: ["réécoute"] },
    { title: "Fugu", note: 3, cover: "music/fugu.webp", link: "https://rateyourmusic.com/release/single/nepal/fugu/", format: "single" },
    { title: "James Worthy", note: 3.5, cover: "music/jamesworthy.webp", link: "https://rateyourmusic.com/release/single/nepal/james-worthy/", format: "single" },
    { title: "Baby Milo", note: 3, cover: "music/babymilo.webp", link: "https://rateyourmusic.com/release/single/nepal/baby-milo/", format: "single" },
    { title: "Ibiki", note: 2.5, cover: "music/ibiki.webp", link: "https://rateyourmusic.com/release/single/nepal/ibiki/", format: "single" },
    { title: "16par16", note: 3, cover: "music/seize.webp", link: "https://rateyourmusic.com/release/ep/nepal/16par16/", format: "ep" },
    { title: "16par16 Remix", note: 3, cover: "music/seizer.webp", link: "https://rateyourmusic.com/release/ep/nepal/16par16-remix/", format: "ep" },
    { title: "Grandmaster Splinter", note: 2.5, cover: "music/grandmaster.jpg", link: "https://rateyourmusic.com/release/mixtape/grandmaster-splinter/grandmaster-splinter/", format: "mixtape" },
    { title: "Adios Bahamas", note: 4, cover: "music/adiosbahamas.webp", link: "https://rateyourmusic.com/release/album/nepal/adios-bahamas/", tags: ["réécoute","bought"] },
  ],
  "Knocked Loose": [
    { title: "You Won't Go Before You're Supposed To", note: 4, cover: "music/youwontgo.webp", link: "https://rateyourmusic.com/release/album/knocked-loose/you-wont-go-before-youre-supposed-to/" },
  ],
  "Run the Jewels": [
    { title: "RTJ4", note: 2, cover: "music/rtj.webp", link: "https://rateyourmusic.com/release/album/run-the-jewels/rtj4/" },
  ],
  "Frank Ocean": [
    { title: "Blonde", note: 3, cover: "music/blonde.webp", link: "https://rateyourmusic.com/release/album/frank-ocean/blonde/" },
  ],
  "Coralie Clément": [
    { title: "Salle des pas perdus", note: 4, cover: "music/pasperdus.webp", link: "https://rateyourmusic.com/release/album/coralie-clement/salle-des-pas-perdus/", tags: ["réécoute","bought"] },
  ],
  "Childish Gambino": [
    { title: "Camp", note: 2.5, cover: "music/camp.webp", link: "https://rateyourmusic.com/release/album/childish-gambino/camp/" },
  ],
  "Kaaris": [
    { title: "Or noir, pt. 2", note: 3.5, cover: "music/ornoir2.webp", link: "https://rateyourmusic.com/release/album/kaaris/or-noir-pt-2/" },
  ],
  "Marie Plassard [completed]": [
    { title: "Nacarat", note: 1, cover: "music/nacarat.webp", link: "https://rateyourmusic.com/release/album/marie-plassard/nacarat/" },
    { title: "SPLEEN", note: 1.5, cover: "music/SPLEEN.webp", link: "https://rateyourmusic.com/release/album/marie-plassard/spleen/" },
  ],
  "Amaarae": [
    { title: "Fountain Baby", note: 3, cover: "music/fountainbaby.webp", link: "https://rateyourmusic.com/release/album/amaarae/fountain-baby/" },
  ],
  "Boldy James": [
    { title: "The Price of Tea in China", note: 3.5, cover: "music/teainchina.webp", link: "https://rateyourmusic.com/release/album/boldy-james-and-the-alchemist/the-price-of-tea-in-china/" },
  ],
  "Death Grips": [
    { title: "The Money Store", note: 2, cover: "music/themoneystore.webp", link: "https://rateyourmusic.com/release/album/death-grips/the-money-store/" },
    { title: "Bottomless Pit", note: 2.5, cover: "music/bottomlesspit.webp", link: "https://rateyourmusic.com/release/album/death-grips/bottomless-pit/" },
  ],
  "By Storm": [
    { title: "My Ghosts Go Ghost", note: 1, cover: "music/ghosts.webp", link: "https://rateyourmusic.com/release/album/by-storm/my-ghosts-go-ghost/" },
  ],
  "Oxmo Puccino": [
    { title: "Le cactus de Sibérie", note: 3, cover: "music/cactussiberie.webp", link: "https://rateyourmusic.com/release/album/oxmo-puccino/le-cactus-de-siberie/" },
  ],
  "ptite soeur": [
    { title: "Pretty Dollcorpse", note: 4, cover: "music/dollcorpse.webp", link: "https://rateyourmusic.com/release/album/ptite-soeur-neophron-femtogo/pretty-dollcorpse/" },
    { title: "NODA", note: 2, cover: "music/noda.webp", link: "https://rateyourmusic.com/release/album/ptite-soeur-neophron/noda/" },
  ],
  "Jamiroquai": [
    { title: "A Funk Odyssey", note: 4, cover: "music/funkodyssey.webp", link: "https://rateyourmusic.com/release/album/jamiroquai/a-funk-odyssey/" },
    { title: "Dynamite", note: 3.5, cover: "music/dynamite.webp", link: "https://rateyourmusic.com/release/album/jamiroquai/dynamite/" },
  ],
  "Huntrill": [
    { title: "Nouvelle Trap 2", note: 3.5, cover: "music/nouvelletrap2.webp", link: "https://rateyourmusic.com/release/album/huntrill/nouvelle-trap-2/", tags: ["réécoute x2"] },
    { title: "Le bruit de la machine à billets", note: 3, cover: "music/machineàbillets.webp", link: "https://rateyourmusic.com/release/album/huntrill/le-bruit-de-la-machine-a-billets/" },
  ],
  "Laufey": [
    { title: "Bewitched", note: 3.5, cover: "music/bewitched.webp", link: "https://rateyourmusic.com/release/album/laufey/bewitched/" },
  ],
  "Ariana Grande": [
    { title: "Positions", note: 3.5, cover: "music/positions.webp", link: "https://rateyourmusic.com/release/album/ariana-grande/positions/" },
  ],
  "Denzel Curry": [
    { title: "Melt My Eyez See Your Future", note: 3.5, cover: "music/eyez.webp", link: "https://rateyourmusic.com/release/album/denzel-curry/melt-my-eyez-see-your-future/" },
  ],
  "Olivia Dean": [
    { title: "The Art of Loving", note: 3.5, cover: "music/artofloving.webp", link: "https://rateyourmusic.com/release/album/olivia-dean/the-art-of-loving/" },
  ],
  "劣": [
    { title: "垃圾场", note: 3, cover: "music/垃圾场.webp", link: "https://rateyourmusic.com/release/album/%E5%8A%A3/%E5%9E%83%E5%9C%BE%E5%9C%BA/" },
  ],
  "Yeat": [
    { title: "Luh Leakyz Vol. 1", note: 3, cover: "music/luh.webp", link: "https://rateyourmusic.com/release/mixtape/yeat/luh-leakyz-vol-1/" },
  ],
  "Legend Yae": [
    { title: "Drugs & a Mic", note: 2.5, cover: "music/drugsmic.webp", link: "https://rateyourmusic.com/release/ep/legend-yae/drugs-and-a-mic/" },
  ],
  "Night Lovell": [
    { title: "My Blood as the Ink", note: 3.5, cover: "music/blood.webp", link: "https://rateyourmusic.com/release/album/night-lovell/my-blood-as-the-ink/" },
  ],
  "Ravyn Lenae": [
    { title: "Bird's Eye", note: 3, cover: "music/birdseye.webp", link: "https://rateyourmusic.com/release/album/ravyn-lenae/birds-eye/" },
  ],
  "XXXTENTACION": [
    { title: "17", note: 4, cover: "music/17.webp", link: "https://rateyourmusic.com/release/album/xxxtentacion/17/" },
  ],
  "ADÉLA": [
    { title: "Prima", note: 3, cover: "music/prima.webp", link: "https://rateyourmusic.com/release/album/adela/prima/" },
  ],
  "Faye Webster": [
    { title: "I Know I'm Funny haha", note: 2.5, cover: "music/funny.webp", link: "https://rateyourmusic.com/release/album/faye-webster/i-know-im-funny-haha/" },
  ],
  "Pinegrove": [
    { title: "Everything So Far", note: 2.5, cover: "music/everythingsofar.webp", link: "https://rateyourmusic.com/release/comp/pinegrove/everything-so-far/" },
  ],
  "underscores": [
    { title: "U", note: 2.5, cover: "music/U.webp", link: "https://rateyourmusic.com/release/album/underscores/u/" },
  ],
  "Nemzzz": [
    { title: "Gass", note: 3, cover: "music/gass.webp", link: "https://rateyourmusic.com/release/single/nemzzz/gass/", format: "single", tags: ["réécoute"] },
  ],
  "The Strokes": [
    { title: "Reality Awaits", note: 3, cover: "music/realityawaits.webp", link: "https://rateyourmusic.com/release/album/the-strokes/reality-awaits/" },
  ],
  "WILLOW": [
    { title: "Lately I Feel Everything", note: 3, cover: "music/feeleverything.webp", link: "https://rateyourmusic.com/release/album/willow/lately-i-feel-everything-4/" },
  ],
  "Vylet Pony": [
    { title: "Monarch of Monsters", note: 2.5, cover: "music/monarchofmonsters.webp", link: "https://rateyourmusic.com/release/album/vylet-pony/monarch-of-monsters/" },
  ],
  "Vampire Weekend": [
    { title: "Only God Was Above Us", note: 2.5, cover: "music/godaboveus.webp", link: "https://rateyourmusic.com/release/album/vampire-weekend/only-god-was-above-us" },
  ],
  "Tyler, The Creator": [
    { title: "Call Me If You Get Lost", note: 3.5, cover: "music/callme.webp", link: "https://rateyourmusic.com/release/album/tyler-the-creator/call-me-if-you-get-lost/" },
  ],
  "13 Block": [
    { title: "Blo", note: 3.5, cover: "music/blo.webp", link: "https://rateyourmusic.com/release/album/13-block/blo/", tags: ["réécoute"] },
  ],
  "Kendrick Lamar": [
    { title: "GNX", note: 3.5, cover: "music/GNX.webp", link: "https://rateyourmusic.com/release/album/kendrick-lamar/gnx/", tags: ["réécoute"] },
  ],
  "Magdalena Bay": [
    { title: "Imaginal Disk", note: 3, cover: "music/imaginaldisk.webp", link: "https://rateyourmusic.com/release/album/magdalena-bay/imaginal-disk/" },
  ],
  "Don Toliver": [
    { title: "Nitrous", note: 3, cover: "music/nitrous.webp", link: "https://rateyourmusic.com/release/album/don-toliver/nitrous/" },
  ],
  "A Tribe Called Quest": [
    { title: "The Low End Theory", note: 3, cover: "music/thelowendtheory.webp", link: "https://rateyourmusic.com/release/album/a-tribe-called-quest/the-low-end-theory/" },
  ],
  "63KLUF": [
    { title: "Dancing in the Rain", note: 1.5, cover: "music/intherain.webp", link: "https://rateyourmusic.com/release/album/63kluf/dancing-in-the-rain/" },
  ],
  "Alpha Wann": [
    { title: "Du pain et des jeux", note: 2, cover: "music/dupain.webp", link: "https://rateyourmusic.com/release/album/alpha-wann/du-pain-et-des-jeux/" },
  ],
  "Risette": [
    { title: "Risette", note: 3.5, cover: "music/risette.webp", link: "https://rateyourmusic.com/release/album/risette/risette/" },
  ],
  "Isobel": [
    { title: "Scarlet", note: 2.5, cover: "music/scarlet.webp", link: "https://rateyourmusic.com/release/album/isobel/scarlet/" },
  ],
  "Pomodorosa": [
    { title: "Pomodorosa", note: 3.5, cover: "music/pomodorosa.webp", link: "https://rateyourmusic.com/release/album/pomodorosa/pomodorosa/" },
  ],
  "Naran Ratan": [
    { title: "trees etc.", note: 3, cover: "music/trees.webp", link: "https://rateyourmusic.com/release/album/naran-ratan/trees-etc/" },
  ],
  "Rourourourous": [
    { title: "ひとびと", note: 3, cover: "music/ひとびと.webp", link: "https://rateyourmusic.com/release/album/%E3%83%AB%E3%83%AB%E3%83%AB%E3%83%AB%E3%82%BA/%E3%81%B2%E3%81%A8%E3%81%B3%E3%81%A8/" },
  ],
  "DJ小女孩": [
    { title: "节奏的主人", note: 4, cover: "music/节奏的主人.webp", link: "https://rateyourmusic.com/release/ep/dj%E5%B0%8F%E5%A5%B3%E5%AD%A9/%E8%8A%82%E5%A5%8F%E7%9A%84%E4%B8%BB%E4%BA%BA/", format: "ep", tags: ["réécoute"] },
  ],
  "Eikichi Yazawa": [
    { title: "Goldrush", note: 3, cover: "music/goldrush.webp", link: "https://rateyourmusic.com/release/album/eikichi-yazawa/goldrush/" },
  ],
  "後藤まりこ": [
    { title: "299792458", note: 2.5, cover: "music/299792458.webp", link: "https://rateyourmusic.com/release/album/%E5%BE%8C%E8%97%A4%E3%81%BE%E3%82%8A%E3%81%93/299792458/" },
  ],
  "المصريين": [
    { title: "موسيقي حديثة", note: 3, cover: "music/موسيقي حديثة.webp", link: "https://rateyourmusic.com/release/album/%D8%A7%D9%84%D9%85%D8%B5%D8%B1%D9%8A%D9%8A%D9%86/%D9%85%D9%88%D8%B3%D9%8A%D9%82%D9%8A-%D8%AD%D8%AF%D9%8A%D8%AB%D8%A9-1/" },
  ],
  "elliebell": [
    { title: "Epiphanies Tore Through", note: 2.5, cover: "music/epiphanies.webp", link: "https://rateyourmusic.com/release/album/elliebell/epiphanies-tore-through/" },
  ],
  "Forest Spirit, Sun on Your Back": [
    { title: "Winnowing", note: 3, cover: "music/winnowing.webp", link: "https://rateyourmusic.com/release/album/forest-spirit-sun-on-your-back/winnowing/" },
  ],
  "iza tkm": [
    { title: "I Music Listen", note: 3, cover: "music/imusiclisten.webp", link: "https://rateyourmusic.com/release/album/iza-tkm/i-music-listen/" },
  ],
  "Choker": [
    { title: "Heaven Ain't Sold", note: 3, cover: "music/heaven.webp", link: "https://rateyourmusic.com/release/album/choker/heaven-aint-sold/" },
  ],
  "실리카겔": [
    { title: "Ballad of You", note: 3, cover: "music/balladofyou.webp", link: "https://rateyourmusic.com/release/album/%EC%8B%A4%EB%A6%AC%EC%B9%B4%EA%B2%94/ballad-of-you/" },
  ],
  "Chuck Strangers": [
    { title: "Glory of the King's Hand", note: 2.5, cover: "music/gloryking.webp", link: "https://rateyourmusic.com/release/album/chuck-strangers/glory-of-the-kings-hand/" },
  ],
  "小袋成彬": [
    { title: "一張羅", note: 3, cover: "music/張羅.webp", link: "https://rateyourmusic.com/release/album/%E5%B0%8F%E8%A2%8B%E6%88%90%E5%BD%AC-5lack/%E4%B8%80%E5%BC%B5%E7%BE%85/" },
  ],
  "Rockie Rode": [
    { title: "Rockie", note: 3, cover: "music/rockie.webp", link: "https://rateyourmusic.com/release/album/rockie-rode/rockie/" },
  ],
  "Red Velvet": [
  ],
  "f(x)": [
    { title: "Pink Tape", note: 2, cover: "music/pinktape.webp", link: "https://rateyourmusic.com/release/album/f_x/pink-tape/" },
  ],
  "James Blake": [
    { title: "Trying Times", note: 3, cover: "music/ttimes.webp", link: "https://rateyourmusic.com/release/album/james-blake/trying-times/" },
  ],
  "Kenny Mason": [
    { title: "Bulldawg: Graveyard Shift", note: 3.5, cover: "music/bulldawg.webp", link: "https://rateyourmusic.com/release/album/kenny-mason/bulldawg-graveyard-shift-1/" },
  ],
  "⣎⡇ꉺლ༽இ•̛)ྀ◞ ༎ຶ ༽ৣৢ؞ৢ؞ؖ ꉺლ": [
    { title: "ʅ():: ● o ● o ●  ҈҈҈҈҈ :()(", note: 3.5, cover: "music/●.webp", link: "https://rateyourmusic.com/release/album/%E2%A3%8E%E2%A1%87%EA%89%BA%E1%83%9A%E0%BC%BD%E0%AE%87%E2%80%A2%CC%9B_%E0%BE%80%E2%97%9E-%E0%BC%8E%E0%BA%B6-%E0%BC%BD%E0%A7%A3%E0%A7%A2%D8%9E%E0%A7%A2%D8%9E%D8%96-%EA%89%BA%E1%83%9A/%CA%85-%E2%97%8F-o-%E2%97%8F-o-%E2%97%8F-%D2%88%D2%88%D2%88%D2%88%D2%88-/" },
  ],
  "Tinashe": [
    { title: "Popstar", note: 3, cover: "music/popstar.webp", link: "https://rateyourmusic.com/release/album/tinashe/popstar/" },
  ],
  "NewJeans": [
    { title: "Get Up", note: 4, cover: "music/getup.webp", link: "https://rateyourmusic.com/release/ep/newjeans/get-up/", format: "ep" },
  ],
  "BTS": [
    { title: "Love Yourself 轉 'Tear'", note: 1.5, cover: "music/tear.webp", link: "https://rateyourmusic.com/release/album/bts/love-yourself-%E8%BD%89-tear/" },
  ],
  "Wonder Girls": [
    { title: "Reboot", note: 3, cover: "music/reboot.webp", link: "https://rateyourmusic.com/release/album/wonder-girls/reboot/" },
  ],
  "SHINee": [
    { title: "1 of 1", note: 2.5, cover: "music/1of1.webp", link: "https://rateyourmusic.com/release/album/shinee/1-of-1/" },
  ],
  "underscores": [
    { title: "Wallsocket", note: 2.5, cover: "music/wallsocket.webp", link: "https://rateyourmusic.com/release/album/underscores/wallsocket/" },
  ]
};