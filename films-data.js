// ── Data Films ──
const filmsData = {
  "Christopher Nolan": [
    { title: "Interstellar", note: 4.5, cover: "films/interstellar.webp", link: "https://www.senscritique.com/film/interstellar/388583", tags: ["archived"] },
    { title: "Inception", note: 4.5, cover: "films/inception.jpg", link: "https://www.senscritique.com/film/inception/471143", tags: ["archived"] },
    { title: "The Dark Knight - Le Chevalier noir", note: 4, cover: "films/thedarkknight.webp", link: "https://www.senscritique.com/film/the_dark_knight_le_chevalier_noir/419456", tags: ["archived"] },
    { title: "Oppenheimer", note: 3.5, cover: "films/oppenheimer.webp", link: "https://www.senscritique.com/film/oppenheimer/45419890", tags: ["archived"] },
    { title: "Batman Begins", note: 3.5, cover: "films/batmanbegins.webp", link: "https://www.senscritique.com/film/batman_begins/368879", tags: ["archived"] },
    { title: "Insomnia", note: 3.5, cover: "films/insomnia.jpg", link: "https://www.senscritique.com/film/insomnia/461694", tags: ["archived"] },
    { title: "Memento", note: 3.5, cover: "films/memento.jpg", link: "https://www.senscritique.com/film/memento/473176", tags: ["archived"] },
    { title: "Le Prestige", note: 3, cover: "films/leprestige.jpg", link: "https://www.senscritique.com/film/le_prestige/484187", tags: ["archived"] },
    { title: "Following", note: 2.5, cover: "films/following.jpg", link: "https://www.senscritique.com/film/following_le_suiveur/382251", tags: ["archived"] },
    { title: "Doodlebug", note: null, cover: "films/doodlebug.jpg", link: "https://www.senscritique.com/film/doodlebug/404551", tags: ["archived","court métrage"] },
    { title: "Tarantella", note: null, cover: "films/tarantella.jpg", link: "https://www.senscritique.com/film/tarantella/24971949", tags: ["archived","court métrage"] },
    { title: "L'Odyssée", note: 4, cover: "films/odyssee.webp", link: "https://www.senscritique.com/film/l_odyssee/81361437", tags: ["archived"] },
    { title: "Quay", note: null, cover: "films/quay.jpg", link: "https://www.senscritique.com/film/quay/16742508", tags: ["archived","court métrage"] },
    { title: "The Dark Knight Rises", note: 3, cover: "films/thedarkknightrises.webp", link: "https://www.senscritique.com/film/the_dark_knight_rises/427132", tags: ["archived"] },
    { title: "Dunkerque", note: 2.5, cover: "films/dunkerque.jpg", link: "https://www.senscritique.com/film/dunkerque/17103116", tags: ["archived"] },
  ],
    "Aleksandr Petrov [completed]": [
    { title: "Le Rêve d'un homme ridicule", note: 4.5, cover: "films/hommeridicule.jpg", link: "https://www.senscritique.com/film/le_reve_d_un_homme_ridicule/485462", tags: ["coup de coeur","court métrage"] },
    { title: "Le Vieil Homme et la Mer", note: 4, cover: "films/vieilhommeetmer.jpg", link: "https://www.senscritique.com/film/le_vieil_homme_et_la_mer/372930", tags: ["court métrage"] },
    { title: "La Sirène", note: 4, cover: "films/lasirene.jpg", link: "https://www.senscritique.com/film/la_sirene/1225870", tags: ["court métrage"] },
    { title: "Mon amour", note: 3, cover: "films/monamour.jpg", link: "https://www.senscritique.com/film/mon_amour/470451", tags: ["court métrage"] },
    { title: "La Vache", note: 3, cover: "films/lavache.jpg", link: "https://www.senscritique.com/film/la_vache/403933", tags: ["court métrage"] },
    { title: "Firebird", note: 3, cover: "films/firebird.jpg", link: "https://www.senscritique.com/film/firebird/39011325", tags: ["court métrage"] },
    { title: "Russian Railways", note: 3, cover: "films/russianrailways.jpg", link: "https://www.senscritique.com/film/russian_railways/77841626", tags: ["court métrage"] },
    { title: "The Marathon", note: 2.5, cover: "films/themarathon.jpg", link: "https://www.senscritique.com/film/the_marathon/384124", tags: ["court métrage"] },
  ],
  "Peter Foldes": [
    { title: "On Closer Inspection", note: 3.5, cover: "films/oncloserinspection.png", link: "https://www.senscritique.com/film/on_closer_inspection/39788325", tags: ["court métrage"] },
    { title: "La faim", note: null, cover: "films/lafaim.jpg", link: "https://www.senscritique.com/film/la_faim/423152", tags: ["court métrage"] },
    { title: "Metadata", note: null, cover: "films/metadata.jpg", link: "https://www.senscritique.com/film/metadata/39783473", tags: ["court métrage"] },
    { title: "Plus Vite", note: null, cover: "films/plusvite.jpg", link: "https://www.senscritique.com/film/plus_vite/450266", tags: ["court métrage"] },
    { title: "Un garçon plein d'avenir", note: null, cover: "films/ungarconpleindavenir.jpg", link: "https://www.senscritique.com/film/un_garcon_plein_d_avenir/27851836", tags: ["court métrage"] },
    { title: "Appétit d'oiseau", note: null, cover: "films/appetitdoiseau.jpg", link: "https://www.senscritique.com/film/appetit_d_oiseau/13020568", tags: ["court métrage"] },
    { title: "A Short Vision", note: null, cover: "films/ashortvision.jpg", link: "https://www.senscritique.com/film/a_short_vision/13053528", tags: ["court métrage"] },
  ],
  "Frédéric Back": [
    { title: "Illusion ?", note: 4, cover: "films/illusion.webp", link: "https://www.senscritique.com/film/illusion/453450", tags: ["court métrage"] },
    { title: "Tout Rien", note: 4, cover: "films/toutrien.webp", link: "https://www.senscritique.com/film/tout_rien/495941", tags: ["court métrage"] },
    { title: "Abracadabra", note: 3, cover: "films/abracadabra.webp", link: "https://www.senscritique.com/film/abracadabra/387546", tags: ["court métrage"] },
    { title: "Inon ou la Conquête du feu", note: 2.5, cover: "films/inon.webp", link: "https://www.senscritique.com/film/inon_ou_la_conquete_du_feu/451138", tags: ["court métrage"] },
    { title: "Taratata !", note: 2.5, cover: "films/taratata.jpg", link: "https://www.senscritique.com/film/taratata/484860", tags: ["court métrage"] },
    { title: "La Création des oiseaux", note: 2, cover: "films/lacreationdesoiseaux.webp", link: "https://www.senscritique.com/film/la_creation_des_oiseaux/466433", tags: ["court métrage"] },
  ],
  "René Laloux": [
    { title: "La Planète sauvage", note: 3.5, cover: "films/laplanetesauvage.png", link: "https://www.senscritique.com/film/la_planete_sauvage/474489" },
    { title: "La Prisonnière", note: 3.5, cover: "films/laprisonniere.jpg", link: "https://www.senscritique.com/film/la_prisonniere/379335", tags: ["court métrage"] },
    { title: "Les Achalunés", note: 0.5, cover: "films/lesachalunes.jpg", link: "https://www.senscritique.com/film/les_achalunes/12110226", tags: ["court métrage"] },
    { title: "Tic Tac", note: 0.5, cover: "films/tictac.jpg", link: "https://www.senscritique.com/film/tic_tac/16866395", tags: ["court métrage"] },
    { title: "Les Temps morts", note: null, cover: "films/lestempsmorts.jpg", link: "https://www.senscritique.com/film/les_temps_morts/450104", tags: ["court métrage"] },
    { title: "Les Dents du singe", note: null, cover: "films/lesdentsdusinge.jpg", link: "https://www.senscritique.com/film/les_dents_du_singe/552178", tags: ["court métrage"] },
  ],
  "Michael Dudok de Wit": [
    { title: "La Tortue rouge", note: 4, cover: "films/latortuerouge.jpg", link: "https://www.senscritique.com/film/la_tortue_rouge/10900169", tags: ["coup de coeur"] },
    { title: "Père et fille", note: null, cover: "films/pereetfille.jpg", link: "https://www.senscritique.com/film/pere_et_fille/476376", tags: ["court métrage"] },
    { title: "Tom Sweep", note: null, cover: "films/tomsweep.jpg", link: "https://www.senscritique.com/film/tom_sweep/433403", tags: ["court métrage"] },
    { title: "L'Arôme du thé", note: 0.5, cover: "films/laromeduthe.jpg", link: "https://www.senscritique.com/film/l_arome_du_the/480159", tags: ["court métrage"] },
  ],
  "Jean-Luc Godard": [
    { title: "Le Petit Soldat", note: 4, cover: "films/lepetitsoldat.jpg", link: "https://www.senscritique.com/film/le_petit_soldat/428321", tags: ["coup de coeur"] },
    { title: "Vivre sa vie", note: 3.5, cover: "films/vivresavie.jpg", link: "https://www.senscritique.com/film/vivre_sa_vie/372817" },
    { title: "Deux ou trois choses que je sais d'elle", note: 0.5, cover: "films/deuxoutroischoses.jpg", link: "https://www.senscritique.com/film/deux_ou_trois_choses_que_je_sais_d_elle/438890" },
    { title: "Je vous salue, Sarajevo", note: null, cover: "films/sarajevo.jpg", link: "https://www.senscritique.com/film/je_vous_salue_sarajevo/495688", tags: ["court métrage"] },
    { title: "La Chinoise", note: 3.5, cover: "films/lachinoise.webp", link: "https://www.senscritique.com/film/la_chinoise/392757", tags: ["archived"] },
    { title: "Pierrot le Fou", note: 3.5, cover: "films/pierrot.webp", link: "https://www.senscritique.com/film/pierrot_le_fou/369785", tags: ["archived"] },
  ],
  "Chad Stahelski": [
    { title: "John Wick", note: 3.5, cover: "films/johnwick.png", link: "https://www.senscritique.com/film/john_wick/11989542" },
    { title: "John Wick 2", note: 3.5, cover: "films/johnwick2.webp", link: "https://www.senscritique.com/film/john_wick_2/13221402" },
    { title: "John Wick - Parabellum", note: 3.5, cover: "films/johnwick3.webp", link: "https://www.senscritique.com/film/john_wick_parabellum/253583030" },
  ],
  "Jan Švankmajer": [
    { title: "Obscurité, lumière, obscurité", note: null, cover: "films/obscurite.jpg", link: "https://www.senscritique.com/film/obscurite_lumiere_obscurite/426157", tags: ["court métrage"] },
    { title: "Meat Love", note: null, cover: "films/meatlove.jpg", link: "https://www.senscritique.com/film/meat_love/476726", tags: ["court métrage"] },
    { title: "Les Possibilités du dialogue", note: null, cover: "films/lespossibilitesdudialogue.jpg", link: "https://www.senscritique.com/film/les_possibilites_du_dialogue/495460", tags: ["court métrage"] },
  ],
  "Phil Lord": [
    { title: "21 Jump Street", note: 4, cover: "films/21jumpstreet.jpg", link: "https://www.senscritique.com/film/21_jump_street/405826" },
    { title: "22 Jump Street", note: 4, cover: "films/22jumpstreet.jpg", link: "https://www.senscritique.com/film/22_jump_street/7937020" },
  ],
  "Naoto Yamakawa": [
    { title: "Attack on the Bakery", note: 4, cover: "films/bakery.jpg", link: "https://www.senscritique.com/film/attack_on_the_bakery/16798354", tags: ["coup de coeur","court métrage"] },
    { title: "A Girl, She Is 100%", note: 3.5, cover: "films/agirlsheis.jpg", link: "https://www.senscritique.com/film/a_girl_she_is_100/43801189", tags: ["court métrage"] },
  ],
  "Anthony Russo": [
    { title: "Avengers: Infinity War", note: 4, cover: "films/infinitywar.jpg", link: "https://www.senscritique.com/film/avengers_infinity_war/9008787" },
    { title: "Avengers: Endgame", note: 3, cover: "films/endgame.jpg", link: "https://www.senscritique.com/film/avengers_endgame/12707585" },
  ],
  "Quentin Tarantino": [
    { title: "Reservoir Dogs", note: 3, cover: "films/reservoirdogs.webp", link: "https://www.senscritique.com/film/reservoir_dogs/430335" },
    { title: "Inglourious Basterds", note: 3, cover: "films/inglourious.webp", link: "https://www.senscritique.com/film/inglourious_basterds/388285" },
  ],
  "Park Chan-Wook": [
    { title: "Old Boy", note: 5, cover: "films/oldboy.png", link: "https://www.senscritique.com/film/old_boy/444625", tags: ["coup de coeur"] },
  ],
  "Sidney Lumet": [
    { title: "Douze Hommes en colère", note: 5, cover: "films/douzehommes.jpg", link: "https://www.senscritique.com/film/douze_hommes_en_colere/370894", tags: ["coup de coeur"] },
  ],
  "Yang Li": [
    { title: "Escape From the 21st Century", note: 5, cover: "films/escape21.webp", link: "https://www.senscritique.com/film/escape_from_the_21st_century/97622952", tags: ["coup de coeur"] },
  ],
  "Bernard Queysanne": [
    { title: "Un homme qui dort", note: 4.5, cover: "films/unhommequidort.jpg", link: "https://www.senscritique.com/film/un_homme_qui_dort/390872", tags: ["coup de coeur"] },
  ],
  "Jean Cocteau": [
    { title: "Le Testament d'Orphée", note: 4.5, cover: "films/letestamentdorphee.jpg", link: "https://www.senscritique.com/film/le_testament_d_orphee/397005", tags: ["coup de coeur"] },
  ],
  "Daniel Kwan": [
    { title: "Everything Everywhere All at Once", note: 4.5, cover: "films/everything.webp", link: "https://www.senscritique.com/film/everything_everywhere_all_at_once/41357764", tags: ["coup de coeur"] },
  ],
  "Georges Schwizgebel [completed]": [
    { title: "Fugue", note: 4.5, cover: "films/fugue.jpg", link: "https://www.senscritique.com/film/fugue/456566", tags: ["court métrage","archived"] },
    { title: "D'une peinture... à l'autre", note: 2.5, cover: "films/peinturealautre.webp", link: "https://www.senscritique.com/film/d_une_peinture_a_l_autre/56276766", tags: ["court métrage","archived"] },
    { title: "Zig Zag", note: null, cover: "films/zigzag.jpg", link: "https://www.senscritique.com/film/zig_zag/1341905", tags: ["court métrage","archived"] },
    { title: "Le Vol d'Icare", note: 3, cover: "films/levoldicare.webp", link: "https://www.senscritique.com/film/le_vol_d_icare/444558", tags: ["court métrage","archived"] },
    { title: "Hors-jeu", note: 3.5, cover: "films/horsjeu.webp", link: "https://www.senscritique.com/film/hors_jeu/471721", tags: ["court métrage","archived"] },
    { title: "Le Ravissement de Frank N. Stein", note: 3.5, cover: "films/ravissementfrank.jpg", link: "https://www.senscritique.com/film/le_ravissement_de_frank_n_stein/441831", tags: ["court métrage","archived"] },
    { title: "78 Tours", note: 3, cover: "films/78tours.jpg", link: "https://www.senscritique.com/film/78_tours/422398", tags: ["court métrage","archived"] },
    { title: "Nakounine", note: null, cover: "films/nakounine.jpg", link: "https://www.senscritique.com/film/nakounine/436751", tags: ["documentaire","court métrage","archived"] },
    { title: "Le sujet du tableau", note: 2.5, cover: "films/lesujetdutableau.jpg", link: "https://www.senscritique.com/film/le_sujet_du_tableau/484121", tags: ["court métrage","archived"] },
    { title: "La Course à l'abîme", note: 3.5, cover: "films/lacoursealabime.jpg", link: "https://www.senscritique.com/film/la_course_a_l_abime/367926", tags: ["court métrage","archived"] },
    { title: "La jeune fille et les nuages", note: null, cover: "films/lajeunefille.webp", link: "https://www.senscritique.com/film/la_jeune_fille_et_les_nuages/487606", tags: ["court métrage","archived"] },
    { title: "L'Homme sans ombre", note: 3.5, cover: "films/hommesansombre.jpg", link: "https://www.senscritique.com/film/l_homme_sans_ombre/1358675", tags: ["court métrage","archived"] },
    { title: "Jeu", note: null, cover: "films/jeu.jpg", link: "https://www.senscritique.com/film/jeu/404875", tags: ["court métrage","archived"] },
    { title: "Retouches", note: 3.5, cover: "films/retouches.jpg", link: "https://www.senscritique.com/film/retouches/8287337", tags: ["court métrage","archived"] },
    { title: "Romance", note: null, cover: "films/romance.jpg", link: "https://www.senscritique.com/film/romance/11770081", tags: ["court métrage","archived"] },
    { title: "Chemin Faisant", note: null, cover: "films/cheminfaisant.jpg", link: "https://www.senscritique.com/film/chemin_faisant/377852", tags: ["court métrage","archived"] },
    { title: "La Bataille de San Romano", note: null, cover: "films/sanromano.webp", link: "https://www.senscritique.com/film/la_bataille_de_san_romano/37840540", tags: ["court métrage","archived"] },
    { title: "Le Journal de Darwin", note: 3.5, cover: "films/lejournaldedarwin.webp", link: "https://www.senscritique.com/film/le_journal_de_darwin/44865770", tags: ["court métrage","archived"] },
    { title: "L'Année du daim", note: 3.5, cover: "films/daim.webp", link: "https://www.senscritique.com/film/l_annee_du_daim/432393", tags: ["court métrage","archived"] },
  ],
  "Alain Guiraudie": [
    { title: "Ce vieux rêve qui bouge", note: 4.5, cover: "films/cevieuxreve.jpg", link: "https://www.senscritique.com/film/ce_vieux_reve_qui_bouge/1333244", tags: ["coup de coeur"] },
  ],
  "Martin Scorsese": [
    { title: "Shutter Island", note: 4.5, cover: "films/shutterisland.webp", link: "https://www.senscritique.com/film/shutter_island/405140", tags: ["coup de coeur"] },
    { title: "Taxi Driver", note: 3.5, cover: "films/taxidriver.webp", link: "https://www.senscritique.com/film/taxi_driver/467266", tags: ["coup de coeur","archived"] }
  ],
  "Patrick Imbert": [
    { title: "Le Sommet des dieux", note: 4.5, cover: "films/lesommetdesdieux.jpg", link: "https://www.senscritique.com/film/le_sommet_des_dieux/20012631", tags: ["coup de coeur"] },
  ],
  "Mathieu Kassovitz": [
    { title: "La Haine", note: 4.5, cover: "films/lahaine.webp", link: "https://www.senscritique.com/film/la_haine/472094" },
  ],
  "Joaquim Dos Santos": [
    { title: "Spider-Man: Across the Spider-Verse", note: 4.5, cover: "films/acrossspiderverse.webp", link: "https://www.senscritique.com/film/spider_man_across_the_spider_verse/38465583" },
  ],
  "Bob Persichetti": [
    { title: "Spider-Man : New Generation", note: 4, cover: "films/spidermannewgeneration.webp", link: "https://www.senscritique.com/film/spider_man_new_generation/14954623" },
  ],
  "Fabio Scacchioli": [
    { title: "Miss Candace Hilligoss' Flickering Halo", note: 4, cover: "films/misscandace.jpg", link: "https://www.senscritique.com/film/miss_candace_hilligoss_flickering_halo/24982154", tags: ["court métrage"] },
  ],
  "Caroline Poggi": [
    { title: "Bébé Colère", note: 4, cover: "films/bebecolere.png", link: "https://www.senscritique.com/film/bebe_colere/43518566", tags: ["coup de coeur","court métrage"] },
  ],
  "Tim Egan": [
    { title: "Curve", note: 4, cover: "films/curve.jpg", link: "https://www.senscritique.com/film/curve/23737037", tags: ["court métrage"] },
  ],
  "Elizabeth Chai Vasarhelyi": [
    { title: "Free Solo", note: 4, cover: "films/freesolo.jpg", link: "https://www.senscritique.com/film/free_solo/36158361", tags: ["coup de coeur"] },
  ],
  "Darren Aronofsky": [
    { title: "Requiem for a Dream", note: 4, cover: "films/requiemforadream.jpg", link: "https://www.senscritique.com/film/requiem_for_a_dream/466346" },
  ],
  "Todd Phillips": [
    { title: "Joker", note: 4, cover: "films/joker.webp", link: "https://www.senscritique.com/film/joker/27059297" },
  ],
  "Peter Weir": [
    { title: "The Truman Show", note: 4, cover: "films/thetrumanshow.jpg", link: "https://www.senscritique.com/film/the_truman_show/415454" },
  ],
  "Brad Anderson": [
    { title: "The Machinist", note: 4, cover: "films/themachinist.jpg", link: "https://www.senscritique.com/film/the_machinist/434608" },
  ],
  "David Fincher": [
    { title: "Fight Club", note: 4, cover: "films/fightclub.webp", link: "https://www.senscritique.com/film/fight_club/363185" },
  ],
  "Abbas Kiarostami": [
    { title: "Le Goût de la cerise", note: 3.5, cover: "films/cerise.jpg", link: "https://www.senscritique.com/film/le_gout_de_la_cerise/470935" },
  ],
  "Wim Wenders": [
    { title: "Perfect Days", note: 3.5, cover: "films/perfectdays.webp", link: "https://www.senscritique.com/film/perfect_days/55674665" },
    { title: "Chambre 666", note: 2.5, cover: "films/chambre666.jpg", link: "https://www.senscritique.com/film/chambre_666/379708", tags: ["archived"] },
  ],
  "Sogo Ishii": [
    { title: "Mirrored Mind", note: 3.5, cover: "films/mirroredmind.jpg", link: "https://www.senscritique.com/film/mirrored_mind/38280622" },
  ],
  "Friedrich Wilhelm Murnau": [
    { title: "Nosferatu le vampire", note: 3.5, cover: "films/nosferatu.jpg", link: "https://www.senscritique.com/film/nosferatu_le_vampire/470348", tags: ["coup de coeur"] },
  ],
  "Robert Eggers": [
    { title: "The Lighthouse", note: 3.5, cover: "films/thelighthouse.jpg", link: "https://www.senscritique.com/film/the_lighthouse/30479044" },
  ],
  "Tony Kaye": [
    { title: "American History X", note: 3.5, cover: "films/americanstoryx.jpg", link: "https://www.senscritique.com/film/american_history_x/392288" },
  ],
  "Lorcan Finnegan": [
    { title: "Vivarium", note: 3.5, cover: "films/vivarium.jpg", link: "https://www.senscritique.com/film/vivarium/39308515" },
  ],
  "George Butler": [
    { title: "Pumping Iron", note: 3.5, cover: "films/pumpingiron.jpg", link: "https://www.senscritique.com/film/pumping_iron_arnold_le_magnifique/465603" },
  ],
  "Jerrod Carmichael": [
    { title: "On the Count of Three", note: 3.5, cover: "films/onthecountofthree.jpg", link: "https://www.senscritique.com/film/on_the_count_of_three/43825064" },
  ],
  "Denis Villeneuve": [
    { title: "Premier Contact", note: 3.5, cover: "films/premiercontact.jpg", link: "https://www.senscritique.com/film/premier_contact/11134569" },
  ],
  "Andrew Foerster": [
    { title: "The God Man", note: 3.5, cover: "films/thegodman.jpg", link: "https://www.senscritique.com/film/the_god_man/112316892", tags: ["court métrage"] },
  ],
  "David Leitch": [
    { title: "Bullet Train", note: 3.5, cover: "films/bulletrain.webp", link: "https://www.senscritique.com/film/bullet_train/42556935", tags: ["re-watched"] },
  ],
  "Hideaki Anno": [
    { title: "Ryusei Kacho", note: 3.5, cover: "films/ryuseikacho.jpg", link: "https://www.senscritique.com/film/ryusei_kacho/17202295", tags: ["coup de coeur","court métrage"] },
  ],
  "Mary Harron": [
    { title: "American Psycho", note: 3.5, cover: "films/americanpsycho.jpg", link: "https://www.senscritique.com/film/american_psycho/375957" },
  ],
  "Steven Soderbergh": [
    { title: "Paranoïa", note: 3.5, cover: "films/paranoia.jpg", link: "https://www.senscritique.com/film/paranoia/26804240" },
  ],
  "Yeon Sang-Ho": [
    { title: "Dernier train pour Busan", note: 3.5, cover: "films/busan.webp", link: "https://www.senscritique.com/film/dernier_train_pour_busan/20666236" },
  ],
  "Bong Joon-Ho": [
    { title: "Parasite", note: 3.5, cover: "films/parasite.webp", link: "https://www.senscritique.com/film/parasite/25357970" },
  ],
  "Ridley Scott": [
    { title: "Alien - Le 8ème Passager", note: 3.5, cover: "films/alien.webp", link: "https://www.senscritique.com/film/alien_le_8eme_passager/435660" },
  ],
  "Seth MacFarlane": [
    { title: "Ted", note: 3.5, cover: "films/ted.jpg", link: "https://www.senscritique.com/film/ted/435443" },
  ],
  "Joel Schumacher": [
    { title: "Le Nombre 23", note: 3.5, cover: "films/lenombre23.jpg", link: "https://www.senscritique.com/film/le_nombre_23/444473" },
  ],
  "Jonathan Demme": [
    { title: "Le Silence des agneaux", note: 3.5, cover: "films/lesilencedesagneaux.jpg", link: "https://www.senscritique.com/film/le_silence_des_agneaux/380343" },
  ],
  "Genki Kawamura": [
    { title: "Exit 8", note: 3.5, cover: "films/exit8.webp", link: "https://www.senscritique.com/film/exit_8/106570232" },
  ],
  "Scott Beck": [
    { title: "Heretic", note: 3, cover: "films/heretic.webp", link: "https://www.senscritique.com/film/heretic/85721413" },
  ],
  "Jean-Pierre Jeunet": [
    { title: "Le Fabuleux Destin d'Amélie Poulain", note: 3, cover: "films/ameliepoulain.jpg", link: "https://www.senscritique.com/film/le_fabuleux_destin_d_amelie_poulain/406497" },
  ],
  "Elijah Bynum": [
    { title: "Magazine Dreams", note: 3, cover: "films/magazinedreams.jpg", link: "https://www.senscritique.com/film/magazine_dreams/47765720" },
  ],
  "Chris Sanders": [
    { title: "Le Robot sauvage", note: 3, cover: "films/robotsauvage.webp", link: "https://www.senscritique.com/film/le_robot_sauvage/61044627" },
  ],
  "Bruno Dumont": [
    { title: "France", note: 3, cover: "films/france.jpg", link: "https://www.senscritique.com/film/france/39281781" },
  ],
  "Kelly Reichardt": [
    { title: "Old Joy", note: 3, cover: "films/oldjoy.jpg", link: "https://www.senscritique.com/film/old_joy/415832" },
  ],
  "Lilly Wachowski": [
    { title: "Matrix", note: 3, cover: "films/matrix.webp", link: "https://www.senscritique.com/film/matrix/382239" },
  ],
  "Spike Jonze": [
    { title: "Her", note: 3, cover: "films/her.webp", link: "https://www.senscritique.com/film/her/1301677" },
  ],
  "Wes Anderson": [
    { title: "Fantastic Mr. Fox", note: 2.5, cover: "films/fantasticmrfox.jpg", link: "https://www.senscritique.com/film/fantastic_mr_fox/450461" },
  ],
  "Jared Hess": [
    { title: "A Minecraft Movie", note: 2, cover: "films/minecraft.webp", link: "https://www.senscritique.com/film/minecraft_le_film/10997206" },
  ],
  "Bryan Singer": [
    { title: "Usual Suspects", note: 2, cover: "films/usualsuspects.webp", link: "https://www.senscritique.com/film/usual_suspects/390881" },
  ],
  "Emma Tammi": [
    { title: "Five Nights at Freddy's", note: 2, cover: "films/freddy.webp", link: "https://www.senscritique.com/film/five_nights_at_freddys/16778152" },
  ],
  "Chris Marker": [
    { title: "Sans soleil", note: 0.5, cover: "films/sanssoleil.jpg", link: "https://www.senscritique.com/film/sans_soleil/407618" },
  ],
  "Aaron Fradkin": [
    { title: "The Ballerina", note: 0.5, cover: "films/theballerina.jpg", link: "https://www.senscritique.com/film/the_ballerina/63430922", tags: ["court métrage"] },
  ],
  "Christopher Cox": [
    { title: "Don't Look Away", note: 0.5, cover: "films/dontlookaway.jpg", link: "https://www.senscritique.com/film/don_t_look_away/31960064", tags: ["court métrage"] },
  ],
  "Danièle Huillet": [
    { title: "Dialogue d'ombres", note: 0.5, cover: "films/dialoguedombres.jpg", link: "https://www.senscritique.com/film/dialogue_d_ombres/12575276", tags: ["court métrage"] },
  ],
  "Sean S. Cunningham": [
    { title: "Vendredi 13", note: 0.5, cover: "films/vendredi13.webp", link: "https://www.senscritique.com/film/vendredi_13/469282" },
  ],
  "Toshio Matsumoto": [
    { title: "Phantom", note: null, cover: "films/phantom.jpg", link: "https://www.senscritique.com/film/phantom/12036583", tags: ["court métrage"] },
  ],
  "Chris Cunningham": [
    { title: "Rubber Johnny", note: null, cover: "films/rubberjohnny.jpg", link: "https://www.senscritique.com/film/rubber_johnny/491614", tags: ["court métrage"] },
  ],
  "Harun Farocki": [
    { title: "Feu inextinguible", note: null, cover: "films/feuinextinguible.jpg", link: "https://www.senscritique.com/film/feu_inextinguible/485078", tags: ["court métrage","documentaire"] },
  ],
  "Clément Freze": [
    { title: "Mindliar - Le Dernier Mensonge", note: null, cover: "films/mindliar.jpg", link: "https://www.senscritique.com/film/mindliar_le_dernier_mensonge/103459923", tags: ["documentaire"] },
  ],
  "Simon Shack": [
    { title: "September Clues", note: null, cover: "films/septemberclues.jpg", link: "https://www.senscritique.com/film/september_clues/39789827", tags: ["documentaire"] },
  ],
  "Jérémy Clapin": [
    { title: "J'ai perdu mon corps", note: null, cover: "films/jaiperdumoncorps.webp", link: "https://www.senscritique.com/film/j_ai_perdu_mon_corps/39006031" },
  ],
  "Takeshi Kitano": [
    { title: "Sonatine - Mélodie mortelle", note: 4, cover: "films/sonatine.webp", link: "https://www.senscritique.com/film/sonatine_melodie_mortelle/432069", tags: ["coup de coeur"] },
    { title: "Hana-bi", note: 5, cover: "films/hana-bi.jpg", link: "https://www.senscritique.com/film/hana_bi/412512", tags: ["coup de coeur"] },
    { title: "Violent Cop", note: 4, cover: "films/violentcop.webp", link: "https://www.senscritique.com/film/violent_cop/477454", tags: ["coup de coeur"] },
  ],
  "David Dufresne": [
    { title: "Un pays qui se tient sage", note: null, cover: "films/unpayssage.jpg", link: "https://www.senscritique.com/film/un_pays_qui_se_tient_sage/42372324", tags: ["documentaire"] },
  ],
  "Takahide Hori": [
    { title: "Junk Head", note: 4, cover: "films/junkhead.webp", link: "https://www.senscritique.com/film/junk_head/29568884", tags: ["coup de coeur"] },
  ],
  "Phil Tippett": [
    { title: "Mad God", note: 4, cover: "films/madgod.webp", link: "https://www.senscritique.com/film/mad_god/45240949", tags: ["coup de coeur"] },
    { title: "Prehistoric Beast", note: 3.5, cover: "films/prehistoricbeast.webp", link: "https://www.senscritique.com/film/prehistoric_beast/459836", tags: ["court métrage"] },
    { title: "MutantLand", note: 3, cover: "films/mutantland.jpg", link: "https://www.senscritique.com/film/mutantland/494474", tags: ["court métrage"] },
  ],
  "Kiyoshi Kurosawa": [
    { title: "Cure", note: 3, cover: "films/cure.jpg", link: "https://www.senscritique.com/film/cure/496968" },
  ],
  "Kane Parsons (Kane Pixels) [completed]": [
    { title: "Backrooms", note: 3, cover: "films/backrooms.jpg", link: "https://www.senscritique.com/film/backrooms/54875220" },
  ],
  "Tsui Hark": [
    { title: "Time and Tide", note: 4, cover: "films/timeandtide.webp", link: "https://www.senscritique.com/film/time_and_tide/407152" },
  ],
  "Jun Miyazaki [completed]": [
    { title: "Plastic Tears", note: null, cover: "films/plastictears.jpg", link: "https://www.senscritique.com/film/plastic_tears/124956984", tags: ["court métrage"] },
    { title: "Rapid Fire", note: null, cover: "films/rapidfire.webp", link: "https://www.senscritique.com/film/rapid_fire/54348922", tags: ["court métrage"] },
    { title: "Flip Light Cruiser", note: null, cover: "films/fliplightcruiser.jpg", link: "https://www.senscritique.com/film/flip_light_cruiser/127647685", tags: ["court métrage"] },
    { title: "Brilliant Garden", note: null, cover: "films/brillantgarden.jpg", link: "https://www.senscritique.com/film/brilliant_garden/54348923", tags: ["court métrage"] },
    { title: "Motion Photograffiti", note: null, cover: "films/photograffiti.jpg", link: "https://www.senscritique.com/film/motion_photograffiti/130087983", tags: ["archived","court métrage"] },
    { title: "Border Land", note: null, cover: "films/borderland.jpg", link: "https://www.senscritique.com/film/border_land/102493311", tags: ["archived","court métrage"] },
  ],
  "Arab Loutif": [
    { title: "Jamila's Mirror", note: 5, cover: "films/jamilasmirror.webp", link: "https://www.senscritique.com/film/jamila_s_mirror/71632791", tags: ["documentaire"] },
  ],
  "Andreï Khrjanovski": [
    { title: "Il était une fois Koziavine", note: 4, cover: "films/koziavine.jpg", link: "https://www.senscritique.com/film/il_etait_une_fois_koziavine/468399", tags: ["coup de coeur","court métrage"] },
  ],
  "Chris Marker": [
    { title: "Le Mystère Koumiko", note: null, cover: "films/koumiko.webp", link: "https://www.senscritique.com/film/le_mystere_koumiko/417365" },
  ],
  "Vladimir Petkevitch": [
    { title: "Kak stat chelovekom", note: null, cover: "films/chelovekom.webp", link: "https://www.senscritique.com/film/kak_stat_chelovekom/123005006", tags: ["court métrage"] },
  ],
  "Pierre Kast": [
    { title: "La Brûlure de mille soleils", note: 3, cover: "films/millesoleils.png", link: "https://www.senscritique.com/film/la_brulure_de_mille_soleils/436654", tags: ["court métrage"] },
  ],
  "René Vautier": [
    { title: "Déjà le sang de mai ensemençait novembre", note: 5, cover: "films/mainovembre.jpg", link: "https://www.senscritique.com/film/deja_le_sang_de_mai_ensemencait_novembre/22837356", tags: ["documentaire","coup de coeur"] },
  ],
  "Ingmar Bergman": [
    { title: "Le Septième Sceau", note: 3, cover: "films/septiemesceau.webp", link: "https://www.senscritique.com/film/le_septieme_sceau/478206" },
    { title: "Persona", note: 3, cover: "films/persona.webp", link: "https://www.senscritique.com/film/persona/402466" },
  ],
  "David Lynch": [
    { title: "Mulholland Drive", note: 0.5, cover: "films/mulholland.webp", link: "https://www.senscritique.com/film/mulholland_drive/411899" },
  ],
  "Jean Eustache": [
    { title: "Le Père Noël a les yeux bleus", note: null, cover: "films/perenoel.jpg", link: "https://www.senscritique.com/film/le_pere_noel_a_les_yeux_bleus/394316", tags: ["archived"] },
  ],
  "Nanako Hirose": [
    { title: "book-paper-scissors", note: 4, cover: "films/bps.jpg", link: "https://www.senscritique.com/film/book_paper_scissors/41323664", tags: ["documentaire","archived"] },
  ],
  "Lance Oppenheim": [
    { title: "Primetime", note: 2, cover: "films/primetime.webp", link: "https://www.senscritique.com/film/primetime/134875883", tags: ["archived"] },
  ],
    "Piotr Kamler": [
    { title: "Le Labyrinthe", note: null, cover: "films/labyrinthe.webp", link: "https://www.senscritique.com/film/le_labyrinthe/477555", tags: ["court métrage","archived"] },
  ],
    "James Watkins": [
    { title: "Clayface", note: 3, cover: "films/clayface.webp", link: "https://www.senscritique.com/film/clayface/104794510", tags: ["archived"] },
  ],
    "Yuval Abraham": [
    { title: "Naza", note: null, cover: "films/naza.webp", link: "https://www.senscritique.com/film/naza/139313262", tags: ["documentaire","archived"] },
  ],
    "Hong Sang-Soo": [
    { title: "Nowhere To Lay My Eyes", note: 3.5, cover: "films/ntlme.webp", link: "https://www.senscritique.com/film/nowhere_to_lay_my_eyes/139091813", tags: ["archived"] },
    { title: "Small Flower", note: null, cover: "films/smallflower.webp", link: "https://www.senscritique.com/film/small_flower/129189024", tags: ["court métrage","archived"] },
  ],
    "Stephen Chow": [
    { title: "Crazy Kung-Fu", note: 4, cover: "films/kung.webp", link: "https://www.senscritique.com/film/crazy_kung_fu/376932", tags: ["coup de coeur"] },
  ],
};