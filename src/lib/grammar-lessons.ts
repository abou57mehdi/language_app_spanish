/**
 * Hand-written lessons. Text between ** ** is the part being taught and is
 * highlighted in the UI. Every prompt contains exactly one ____ blank.
 */

export interface GrammarExample {
  es: string;
  en: string;
}

export interface GrammarCard {
  title: string;
  body: string;
  examples: GrammarExample[];
}

export interface GrammarExercise {
  id: string;
  prompt: string;
  en: string;
  answer: string;
  /** Present for tap exercises; absent when the answer is typed. */
  options?: string[];
  why: string;
}

export interface GrammarLesson {
  id: string;
  title: string;
  subtitle: string;
  cards: GrammarCard[];
  exercises: GrammarExercise[];
  /** Forms that reliably show this rule, used to find the learner's own sentences. */
  libraryWords: string[];
}

export const UPCOMING_LESSONS = [
  'My, your, his (mi, tu, su)',
  'Verbs that change inside (quiero, puedo)',
  'Talking about the past',
];

export const GRAMMAR_LESSONS: GrammarLesson[] = [
  {
    id: 'nouns-articles',
    title: 'El, la and plurals',
    subtitle: 'Saying “the”, “a” and “more than one”',
    libraryWords: ['el', 'un', 'una'],
    cards: [
      {
        title: 'Every noun has a gender',
        body: 'Spanish nouns are either masculine or feminine, even objects. The word for “the” changes to match: el for masculine, la for feminine.',
        examples: [
          { es: '**el** libro', en: 'the book' },
          { es: '**la** casa', en: 'the house' },
        ],
      },
      {
        title: 'The ending is a good clue',
        body: 'Most nouns ending in -o are masculine. Most ending in -a, -ción or -dad are feminine. A few common words break the pattern, so learn each noun together with its el or la.',
        examples: [
          { es: 'el perr**o**', en: 'the dog' },
          { es: 'la can**ción**', en: 'the song' },
          { es: '**el** día', en: 'the day (exception)' },
          { es: '**la** mano', en: 'the hand (exception)' },
        ],
      },
      {
        title: 'A and an',
        body: 'Use un with masculine nouns and una with feminine nouns.',
        examples: [
          { es: '**un** hermano', en: 'a brother' },
          { es: '**una** idea', en: 'an idea' },
        ],
      },
      {
        title: 'More than one',
        body: 'Add -s after a vowel and -es after a consonant. “The” becomes plural too: el → los, la → las.',
        examples: [
          { es: '**los** libro**s**', en: 'the books' },
          { es: '**las** casa**s**', en: 'the houses' },
          { es: '**las** ciudad**es**', en: 'the cities' },
        ],
      },
    ],
    exercises: [
      { id: 'libro', prompt: '____ libro', en: 'the book', answer: 'el', options: ['el', 'la'], why: 'Libro ends in -o and is masculine, so el.' },
      { id: 'mesa', prompt: '____ mesa', en: 'the table', answer: 'la', options: ['el', 'la'], why: 'Mesa ends in -a and is feminine, so la.' },
      { id: 'dia', prompt: '____ día', en: 'the day', answer: 'el', options: ['el', 'la'], why: 'Día is an exception: it ends in -a but is masculine.' },
      { id: 'mano', prompt: '____ mano', en: 'the hand', answer: 'la', options: ['el', 'la'], why: 'Mano is an exception: it ends in -o but is feminine.' },
      { id: 'cancion', prompt: '____ canción', en: 'the song', answer: 'la', options: ['el', 'la'], why: 'Nouns ending in -ción are feminine.' },
      { id: 'ciudad', prompt: '____ ciudad', en: 'the city', answer: 'la', options: ['el', 'la'], why: 'Nouns ending in -dad are feminine.' },
      { id: 'perros', prompt: '____ perros', en: 'the dogs', answer: 'los', options: ['el', 'los', 'las'], why: 'Perros is masculine and plural, so los.' },
      { id: 'casas', prompt: '____ casas', en: 'the houses', answer: 'las', options: ['la', 'los', 'las'], why: 'Casas is feminine and plural, so las.' },
      { id: 'hermano', prompt: 'Tengo ____ hermano.', en: 'I have a brother.', answer: 'un', options: ['un', 'una'], why: 'Hermano is masculine, so un.' },
      { id: 'chica', prompt: '____ chica', en: 'a girl', answer: 'una', options: ['un', 'una'], why: 'Chica is feminine, so una.' },
      { id: 'two-houses', prompt: 'dos ____', en: 'two houses (one: casa)', answer: 'casas', why: 'Casa ends in a vowel, so add -s.' },
      { id: 'three-cities', prompt: 'tres ____', en: 'three cities (one: ciudad)', answer: 'ciudades', why: 'Ciudad ends in a consonant, so add -es.' },
      { id: 'two-books', prompt: 'dos ____', en: 'two books (one: libro)', answer: 'libros', why: 'Libro ends in a vowel, so add -s.' },
      { id: 'puerta', prompt: '____ puerta', en: 'the door', answer: 'la', why: 'Puerta ends in -a and is feminine, so la.' },
      { id: 'amigos', prompt: '____ amigos', en: 'the friends', answer: 'los', why: 'Amigos is masculine and plural, so los.' },
      { id: 'idea', prompt: 'Tengo ____ idea.', en: 'I have an idea.', answer: 'una', why: 'Idea is feminine, so una.' },
    ],
  },
  {
    id: 'adjectives',
    title: 'Describing things',
    subtitle: 'Adjectives match the noun',
    libraryWords: [],
    cards: [
      {
        title: 'Adjectives copy the noun',
        body: 'An adjective ending in -o has four forms. It copies the gender and number of the noun it describes.',
        examples: [
          { es: 'el chico alt**o**', en: 'the tall boy' },
          { es: 'la chica alt**a**', en: 'the tall girl' },
          { es: 'los chicos alt**os**', en: 'the tall boys' },
          { es: 'las chicas alt**as**', en: 'the tall girls' },
        ],
      },
      {
        title: 'They usually go after the noun',
        body: 'English says “red house”. Spanish normally says “house red”.',
        examples: [
          { es: 'una casa **roja**', en: 'a red house' },
          { es: 'un gato **negro**', en: 'a black cat' },
        ],
      },
      {
        title: 'Some only change in the plural',
        body: 'Adjectives ending in -e, and most ending in a consonant, are the same for masculine and feminine. Add -s or -es for the plural.',
        examples: [
          { es: 'una ciudad grand**e**', en: 'a big city' },
          { es: 'dos ciudades grande**s**', en: 'two big cities' },
          { es: 'unos libros fácil**es**', en: 'some easy books' },
        ],
      },
    ],
    exercises: [
      { id: 'casa-blanca', prompt: 'una casa ____', en: 'a white house', answer: 'blanca', options: ['blanco', 'blanca', 'blancas'], why: 'Casa is feminine and singular, so blanca.' },
      { id: 'coche-rojo', prompt: 'un coche ____', en: 'a red car', answer: 'rojo', options: ['rojo', 'roja', 'rojos'], why: 'Un tells you coche is masculine and singular, so rojo.' },
      { id: 'chicos-altos', prompt: 'los chicos ____', en: 'the tall boys', answer: 'altos', options: ['alto', 'altos', 'altas'], why: 'Chicos is masculine and plural, so altos.' },
      { id: 'mesas-pequenas', prompt: 'las mesas ____', en: 'the small tables', answer: 'pequeñas', options: ['pequeña', 'pequeños', 'pequeñas'], why: 'Mesas is feminine and plural, so pequeñas.' },
      { id: 'ciudad-grande', prompt: 'una ciudad ____', en: 'a big city', answer: 'grande', options: ['grande', 'granda', 'grandes'], why: 'Grande ends in -e, so it is the same for masculine and feminine.' },
      { id: 'libros-faciles', prompt: 'unos libros ____', en: 'some easy books', answer: 'fáciles', options: ['fácil', 'fácilos', 'fáciles'], why: 'Fácil ends in a consonant, so the plural adds -es.' },
      { id: 'gato-negro', prompt: '____', en: 'a black cat', answer: 'un gato negro', options: ['un gato negro', 'un negro gato'], why: 'Colours go after the noun.' },
      { id: 'noche-fria', prompt: 'la noche ____', en: 'the cold night', answer: 'fría', options: ['frío', 'fría', 'fríos'], why: 'La tells you noche is feminine and singular, so fría.' },
      { id: 'dia-perfecto', prompt: 'un día ____', en: 'a perfect day', answer: 'perfecto', options: ['perfecto', 'perfecta', 'perfectos'], why: 'Día is masculine even though it ends in -a, so perfecto.' },
      { id: 'flores-bonitas', prompt: 'unas flores ____', en: 'some pretty flowers', answer: 'bonitas', options: ['bonita', 'bonitos', 'bonitas'], why: 'Unas tells you flores is feminine and plural, so bonitas.' },
      { id: 'camisa-roja', prompt: 'una camisa ____', en: 'a red shirt (rojo)', answer: 'roja', why: 'Camisa is feminine and singular, so rojo becomes roja.' },
      { id: 'gatos-negros', prompt: 'dos gatos ____', en: 'two black cats (negro)', answer: 'negros', why: 'Gatos is masculine and plural, so negros.' },
      { id: 'casas-blancas', prompt: 'las casas ____', en: 'the white houses (blanco)', answer: 'blancas', why: 'Casas is feminine and plural, so blancas.' },
      { id: 'coches-grandes', prompt: 'unos coches ____', en: 'some big cars (grande)', answer: 'grandes', why: 'Grande only changes in the plural: add -s.' },
      { id: 'chica-alta', prompt: 'una chica ____', en: 'a tall girl (alto)', answer: 'alta', why: 'Chica is feminine and singular, so alta.' },
      { id: 'pregunta-dificil', prompt: 'una pregunta ____', en: 'a difficult question (difícil)', answer: 'difícil', why: 'Difícil ends in a consonant, so it does not change for feminine.' },
    ],
  },
  {
    id: 'pronouns',
    title: 'I, you, he, she',
    subtitle: 'Who is doing it, and when to skip the word',
    libraryWords: ['yo', 'tú', 'él', 'ella', 'usted', 'nosotros', 'nosotras', 'ellos', 'ellas', 'ustedes', 'vosotros', 'vosotras'],
    cards: [
      {
        title: 'One person',
        body: 'The accents matter: tú means “you” but tu means “your”, and él means “he” but el means “the”.',
        examples: [
          { es: '**yo**', en: 'I' },
          { es: '**tú**', en: 'you (a friend)' },
          { es: '**usted**', en: 'you (formal)' },
          { es: '**él** / **ella**', en: 'he / she' },
        ],
      },
      {
        title: 'More than one person',
        body: 'Use the -as forms only when everyone is female. A mixed group uses -os. In Spain, friends are vosotros or vosotras instead of ustedes.',
        examples: [
          { es: '**nosotros** / **nosotras**', en: 'we' },
          { es: '**ustedes**', en: 'you all' },
          { es: '**ellos** / **ellas**', en: 'they' },
        ],
      },
      {
        title: 'You can usually skip it',
        body: 'The verb already shows who you mean, so Spanish often drops the pronoun. Keep it for contrast or to be clear.',
        examples: [
          { es: '**Soy** Ana.', en: 'I am Ana.' },
          { es: '**Yo** soy Ana y **él** es Luis.', en: 'I am Ana and he is Luis.' },
        ],
      },
    ],
    exercises: [
      { id: 'yo-ana', prompt: '____ soy Ana.', en: 'I am Ana.', answer: 'Yo', options: ['Yo', 'Tú', 'Ella'], why: 'Yo means I.' },
      { id: 'tu-amigo', prompt: '____ eres mi amigo.', en: 'You are my friend.', answer: 'Tú', options: ['Yo', 'Tú', 'Él'], why: 'Tú is “you” for a friend.' },
      { id: 'ella-hermana', prompt: '____ es mi hermana.', en: 'She is my sister.', answer: 'Ella', options: ['Él', 'Ella', 'Tú'], why: 'Ella means she.' },
      { id: 'el-hermano', prompt: '____ es mi hermano.', en: 'He is my brother.', answer: 'Él', options: ['Él', 'Ella', 'Yo'], why: 'Él, with an accent, means he.' },
      { id: 'nosotros-amigos', prompt: '____ somos amigos.', en: 'We are friends.', answer: 'Nosotros', options: ['Nosotros', 'Ellos', 'Ustedes'], why: 'Nosotros means we.' },
      { id: 'ellas-hermanas', prompt: '____ son hermanas.', en: 'They (Marta and Ana) are sisters.', answer: 'Ellas', options: ['Ellos', 'Ellas', 'Nosotras'], why: 'Everyone in the group is female, so ellas.' },
      { id: 'ellos-mixed', prompt: '____ son amigos.', en: 'They (Marta, Ana and Luis) are friends.', answer: 'Ellos', options: ['Ellos', 'Ellas', 'Nosotros'], why: 'A mixed group uses ellos.' },
      { id: 'usted-lopez', prompt: '¿Es ____ el señor López?', en: 'Are you Mr López? (formal)', answer: 'usted', options: ['tú', 'usted', 'yo'], why: 'Usted is the polite “you”.' },
      { id: 'drop-yo', prompt: '____', en: 'I am Ana.', answer: 'Soy Ana.', options: ['Soy Ana.', 'Yo Ana.'], why: 'You can drop yo, but you cannot drop the verb.' },
      { id: 'ustedes-amigos', prompt: '____ son mis amigos.', en: 'You all are my friends.', answer: 'Ustedes', options: ['Nosotros', 'Ustedes', 'Tú'], why: 'Ustedes means you all.' },
      { id: 'type-yo', prompt: '____ soy de Madrid.', en: 'I am from Madrid.', answer: 'yo', why: 'Yo means I.' },
      { id: 'type-tu', prompt: '____ eres muy amable.', en: 'You are very kind. (to a friend)', answer: 'tú', why: 'Tú, with an accent, is “you” for a friend.' },
      { id: 'type-el', prompt: '____ es mi padre.', en: 'He is my father.', answer: 'él', why: 'Él, with an accent, means he.' },
      { id: 'type-ella', prompt: '____ es mi madre.', en: 'She is my mother.', answer: 'ella', why: 'Ella means she.' },
      { id: 'type-nosotros', prompt: '____ somos hermanos.', en: 'We are brothers.', answer: 'nosotros', why: 'Nosotros means we. Brothers are male, so -os.' },
    ],
  },
  {
    id: 'ser',
    title: 'Ser: to be',
    subtitle: 'Who you are and what things are like',
    libraryWords: ['soy', 'eres', 'es', 'somos', 'sois', 'son'],
    cards: [
      {
        title: 'The forms of ser',
        body: 'Ser is irregular, so learn these by heart. In Spain you will also hear vosotros sois, “you all are”.',
        examples: [
          { es: 'yo **soy**', en: 'I am' },
          { es: 'tú **eres**', en: 'you are' },
          { es: 'él, ella, usted **es**', en: 'he, she is / you are (formal)' },
          { es: 'nosotros **somos**', en: 'we are' },
          { es: 'ellos, ustedes **son**', en: 'they are / you all are' },
        ],
      },
      {
        title: 'When to use it',
        body: 'Use ser for who someone is, where they are from, their job, and what something is like.',
        examples: [
          { es: '**Soy** Ana.', en: 'I am Ana.' },
          { es: '**Es** de México.', en: 'He or she is from Mexico.' },
          { es: '**Somos** estudiantes.', en: 'We are students.' },
          { es: 'La casa **es** blanca.', en: 'The house is white.' },
        ],
      },
      {
        title: 'No and questions',
        body: 'Put no before the verb. For a yes or no question, keep the words and add ¿ ?. Spanish has a second “to be”, estar, for places and feelings. That is the next lesson.',
        examples: [
          { es: '**No soy** Luis.', en: 'I am not Luis.' },
          { es: '**¿Eres** de España**?**', en: 'Are you from Spain?' },
        ],
      },
    ],
    exercises: [
      { id: 'yo-soy', prompt: 'Yo ____ Ana.', en: 'I am Ana.', answer: 'soy', options: ['soy', 'eres', 'es'], why: 'Yo goes with soy.' },
      { id: 'tu-eres', prompt: 'Tú ____ mi amigo.', en: 'You are my friend.', answer: 'eres', options: ['soy', 'eres', 'es'], why: 'Tú goes with eres.' },
      { id: 'marta-es', prompt: 'Marta ____ profesora.', en: 'Marta is a teacher.', answer: 'es', options: ['eres', 'es', 'son'], why: 'Marta is one person, “she”, so es.' },
      { id: 'nosotros-somos', prompt: 'Nosotros ____ de España.', en: 'We are from Spain.', answer: 'somos', options: ['somos', 'son', 'soy'], why: 'Nosotros goes with somos.' },
      { id: 'ellos-son', prompt: 'Ellos ____ mis padres.', en: 'They are my parents.', answer: 'son', options: ['es', 'somos', 'son'], why: 'Ellos goes with son.' },
      { id: 'coche-es', prompt: 'El coche ____ rojo.', en: 'The car is red.', answer: 'es', options: ['es', 'son', 'eres'], why: 'The car is one thing, so es.' },
      { id: 'casas-son', prompt: 'Las casas ____ blancas.', en: 'The houses are white.', answer: 'son', options: ['es', 'son', 'somos'], why: 'Las casas is plural, so son.' },
      { id: 'mexico-eres', prompt: '¿Tú ____ de México?', en: 'Are you from Mexico?', answer: 'eres', options: ['eres', 'es', 'soy'], why: 'The verb stays the same in a question: tú eres.' },
      { id: 'usted-es', prompt: 'Usted ____ muy amable.', en: 'You are very kind. (formal)', answer: 'es', options: ['eres', 'es', 'son'], why: 'Usted means “you” but uses the same form as he and she: es.' },
      { id: 'luis-y-yo', prompt: 'Luis y yo ____ hermanos.', en: 'Luis and I are brothers.', answer: 'somos', options: ['son', 'somos', 'soy'], why: 'Luis and I means we, so somos.' },
      { id: 'type-soy', prompt: '____ de Madrid.', en: 'I am from Madrid.', answer: 'soy', why: 'Soy already means I am, so yo is not needed.' },
      { id: 'type-es', prompt: 'Mi madre ____ médica.', en: 'My mother is a doctor.', answer: 'es', why: 'Mi madre is “she”, so es.' },
      { id: 'type-son', prompt: 'Mis amigos ____ simpáticos.', en: 'My friends are nice.', answer: 'son', why: 'Mis amigos is “they”, so son.' },
      { id: 'type-somos', prompt: 'Nosotros ____ estudiantes.', en: 'We are students.', answer: 'somos', why: 'Nosotros goes with somos.' },
      { id: 'type-eres', prompt: '¿____ Luis?', en: 'Are you Luis? (to a friend)', answer: 'eres', why: 'You, to a friend, is tú, so eres.' },
      { id: 'type-no-es', prompt: 'No ____ difícil.', en: 'It is not difficult.', answer: 'es', why: 'It uses the same form as he and she: es.' },
    ],
  },
  {
    id: 'estar',
    title: 'Estar, and ser vs estar',
    subtitle: 'The other “to be”: places and feelings',
    libraryWords: ['estoy', 'estás', 'está', 'estamos', 'estáis', 'están'],
    cards: [
      {
        title: 'The forms of estar',
        body: 'Watch the accents: está means “is”, but esta means “this”. In Spain you will also hear vosotros estáis, “you all are”.',
        examples: [
          { es: 'yo **estoy**', en: 'I am' },
          { es: 'tú **estás**', en: 'you are' },
          { es: 'él, ella, usted **está**', en: 'he, she is / you are (formal)' },
          { es: 'nosotros **estamos**', en: 'we are' },
          { es: 'ellos, ustedes **están**', en: 'they are / you all are' },
        ],
      },
      {
        title: 'Where, and how you feel',
        body: 'Use estar for where a person or thing is, and for how someone feels or what state something is in.',
        examples: [
          { es: '**Estoy** en casa.', en: 'I am at home.' },
          { es: 'Ana **está** cansada.', en: 'Ana is tired.' },
          { es: 'La puerta **está** abierta.', en: 'The door is open.' },
        ],
      },
      {
        title: 'Ser or estar?',
        body: 'Ser says what something is: identity, origin, job, character. Estar says where it is or how it is right now. Some adjectives change meaning with the verb.',
        examples: [
          { es: '**Soy** de Madrid.', en: 'I am from Madrid. (origin)' },
          { es: '**Estoy** en Madrid.', en: 'I am in Madrid. (place)' },
          { es: 'Luis **es** aburrido.', en: 'Luis is boring.' },
          { es: 'Luis **está** aburrido.', en: 'Luis is bored.' },
        ],
      },
    ],
    exercises: [
      { id: 'yo-casa', prompt: 'Yo ____ en casa.', en: 'I am at home.', answer: 'estoy', options: ['estoy', 'soy', 'está'], why: 'Being somewhere uses estar, and yo goes with estoy.' },
      { id: 'tu-cansado', prompt: 'Tú ____ cansado.', en: 'You are tired.', answer: 'estás', options: ['eres', 'estás', 'está'], why: 'Tired is how you feel now, so estar: tú estás.' },
      { id: 'madrid-soy', prompt: '____ de Madrid.', en: 'I am from Madrid.', answer: 'Soy', options: ['Soy', 'Estoy'], why: 'Where you are from uses ser.' },
      { id: 'madrid-estoy', prompt: '____ en Madrid.', en: 'I am in Madrid.', answer: 'Estoy', options: ['Soy', 'Estoy'], why: 'Where you are uses estar.' },
      { id: 'puerta', prompt: 'La puerta ____ abierta.', en: 'The door is open.', answer: 'está', options: ['es', 'está', 'están'], why: 'Open is a state, so estar. One door, so está.' },
      { id: 'profesora', prompt: 'Ana ____ profesora.', en: 'Ana is a teacher.', answer: 'es', options: ['es', 'está'], why: 'A job says who someone is, so ser.' },
      { id: 'libros', prompt: 'Los libros ____ en la mesa.', en: 'The books are on the table.', answer: 'están', options: ['son', 'está', 'están'], why: 'Location uses estar, and the books are plural, so están.' },
      { id: 'bored', prompt: 'Luis ____ aburrido.', en: 'Luis is bored.', answer: 'está', options: ['es', 'está'], why: 'Bored is how he feels now: está. Es aburrido would mean he is boring.' },
      { id: 'casa-grande', prompt: 'La casa ____ grande.', en: 'The house is big.', answer: 'es', options: ['es', 'está'], why: 'Size describes what the house is like, so ser.' },
      { id: 'nosotros', prompt: 'Nosotros ____ contentos.', en: 'We are happy. (right now)', answer: 'estamos', options: ['somos', 'estamos', 'están'], why: 'How you feel now uses estar: nosotros estamos.' },
      { id: 'type-estoy', prompt: 'Yo ____ enfermo.', en: 'I am ill.', answer: 'estoy', why: 'Being ill is a state, so estar: yo estoy.' },
      { id: 'type-esta', prompt: '¿Dónde ____ Marta?', en: 'Where is Marta?', answer: 'está', why: 'Asking where someone is uses estar: Marta está.' },
      { id: 'type-estas', prompt: '¿Cómo ____?', en: 'How are you? (to a friend)', answer: 'estás', why: 'How someone feels uses estar: tú estás.' },
      { id: 'type-estan', prompt: 'Mis padres ____ en España.', en: 'My parents are in Spain.', answer: 'están', why: 'Location uses estar, and “they” is están.' },
      { id: 'type-estamos', prompt: 'Nosotros ____ en el coche.', en: 'We are in the car.', answer: 'estamos', why: 'Location uses estar: nosotros estamos.' },
      { id: 'type-es', prompt: 'Mi hermano ____ alto.', en: 'My brother is tall.', answer: 'es', why: 'Height describes what someone is like, so ser: es.' },
    ],
  },
  {
    id: 'hay-tener',
    title: 'Hay and tener',
    subtitle: '“There is” and “I have”',
    libraryWords: ['hay', 'tengo', 'tienes', 'tiene', 'tenemos', 'tenéis', 'tienen'],
    cards: [
      {
        title: 'Hay: there is, there are',
        body: 'Hay never changes. Use it for one thing or many. It says that something exists; estar says where a particular thing is.',
        examples: [
          { es: '**Hay** un gato en la mesa.', en: 'There is a cat on the table.' },
          { es: '**Hay** tres gatos.', en: 'There are three cats.' },
          { es: 'El gato **está** en la mesa.', en: 'The cat is on the table.' },
        ],
      },
      {
        title: 'Tener: to have',
        body: 'Tener is irregular, so learn the forms by heart. In Spain you will also hear vosotros tenéis.',
        examples: [
          { es: 'yo **tengo**', en: 'I have' },
          { es: 'tú **tienes**', en: 'you have' },
          { es: 'él, ella, usted **tiene**', en: 'he, she has / you have (formal)' },
          { es: 'nosotros **tenemos**', en: 'we have' },
          { es: 'ellos, ustedes **tienen**', en: 'they have / you all have' },
        ],
      },
      {
        title: 'Things you “have” in Spanish',
        body: 'Where English says “I am”, Spanish uses tener for age, hunger, thirst, cold and fear.',
        examples: [
          { es: '**Tengo** veinte años.', en: 'I am twenty years old.' },
          { es: '**Tengo** hambre.', en: 'I am hungry.' },
          { es: '¿**Tienes** frío?', en: 'Are you cold?' },
        ],
      },
    ],
    exercises: [
      { id: 'hay-gato', prompt: '____ un gato en la mesa.', en: 'There is a cat on the table.', answer: 'Hay', options: ['Hay', 'Está', 'Tiene'], why: 'Hay means there is.' },
      { id: 'hay-chicos', prompt: '____ dos chicos en la calle.', en: 'There are two boys in the street.', answer: 'Hay', options: ['Hay', 'Son', 'Están'], why: 'Hay is the same for one or many.' },
      { id: 'gato-esta', prompt: 'El gato ____ en la mesa.', en: 'The cat is on the table.', answer: 'está', options: ['hay', 'está'], why: 'You are saying where a particular cat is, so estar.' },
      { id: 'yo-tengo', prompt: 'Yo ____ un hermano.', en: 'I have a brother.', answer: 'tengo', options: ['tengo', 'tienes', 'tiene'], why: 'Yo goes with tengo.' },
      { id: 'tu-tienes', prompt: '¿Tú ____ coche?', en: 'Do you have a car?', answer: 'tienes', options: ['tengo', 'tienes', 'tiene'], why: 'Tú goes with tienes.' },
      { id: 'ana-tiene', prompt: 'Ana ____ un perro.', en: 'Ana has a dog.', answer: 'tiene', options: ['tiene', 'tienen', 'hay'], why: 'Ana is “she”, so tiene.' },
      { id: 'hambre', prompt: '____ hambre.', en: 'I am hungry.', answer: 'Tengo', options: ['Soy', 'Estoy', 'Tengo'], why: 'In Spanish you “have” hunger: tengo hambre.' },
      { id: 'edad', prompt: 'Luis ____ diez años.', en: 'Luis is ten years old.', answer: 'tiene', options: ['es', 'está', 'tiene'], why: 'In Spanish you “have” years: tiene diez años.' },
      { id: 'nosotros', prompt: 'Nosotros ____ una casa.', en: 'We have a house.', answer: 'tenemos', options: ['tenemos', 'tienen', 'tengo'], why: 'Nosotros goes with tenemos.' },
      { id: 'ellos', prompt: 'Ellos ____ dos hijos.', en: 'They have two children.', answer: 'tienen', options: ['tiene', 'tienen', 'tenemos'], why: 'Ellos goes with tienen.' },
      { id: 'type-hay', prompt: 'No ____ leche.', en: 'There is no milk.', answer: 'hay', why: 'There is not is no hay.' },
      { id: 'type-tengo', prompt: 'Yo ____ sed.', en: 'I am thirsty.', answer: 'tengo', why: 'In Spanish you “have” thirst: yo tengo sed.' },
      { id: 'type-tienes', prompt: '¿Cuántos años ____?', en: 'How old are you? (to a friend)', answer: 'tienes', why: 'Age uses tener, and tú goes with tienes.' },
      { id: 'type-tiene', prompt: 'Mi hermana ____ un gato.', en: 'My sister has a cat.', answer: 'tiene', why: 'Mi hermana is “she”, so tiene.' },
      { id: 'type-tenemos', prompt: 'Nosotros ____ frío.', en: 'We are cold.', answer: 'tenemos', why: 'In Spanish you “have” cold: nosotros tenemos frío.' },
      { id: 'type-tienen', prompt: 'Mis amigos ____ miedo.', en: 'My friends are scared.', answer: 'tienen', why: 'In Spanish you “have” fear, and “they” is tienen.' },
    ],
  },
  {
    id: 'ar-verbs',
    title: 'Regular -ar verbs',
    subtitle: 'Hablar, trabajar and many more',
    libraryWords: ['hablo', 'hablas', 'habla', 'hablamos', 'hablan', 'trabajo', 'trabajas', 'trabaja', 'trabajamos', 'trabajan', 'necesito', 'necesitas', 'necesita', 'necesitamos', 'necesitan'],
    cards: [
      {
        title: 'Swap the ending',
        body: 'The basic form of a verb ends in -ar, -er or -ir. To use an -ar verb, remove -ar and add the ending for the person. In Spain, vosotros takes -áis: habláis.',
        examples: [
          { es: 'yo habl**o**', en: 'I speak' },
          { es: 'tú habl**as**', en: 'you speak' },
          { es: 'él, ella, usted habl**a**', en: 'he, she speaks / you speak (formal)' },
          { es: 'nosotros habl**amos**', en: 'we speak' },
          { es: 'ellos, ustedes habl**an**', en: 'they speak / you all speak' },
        ],
      },
      {
        title: 'One pattern, hundreds of verbs',
        body: 'Learn these endings once and you can use every regular -ar verb: trabajar (to work), comprar (to buy), escuchar (to listen), necesitar (to need).',
        examples: [
          { es: 'Trabaj**o** en casa.', en: 'I work at home.' },
          { es: '¿Escuch**as** música?', en: 'Do you listen to music?' },
          { es: 'Necesit**amos** agua.', en: 'We need water.' },
        ],
      },
      {
        title: 'One form, two English meanings',
        body: 'Hablo can mean “I speak” or “I am speaking”. Spanish also has no word for the English “do” in questions.',
        examples: [
          { es: '**Hablo** con Ana.', en: 'I speak with Ana. / I am speaking with Ana.' },
          { es: '¿**Hablas** español?', en: 'Do you speak Spanish?' },
        ],
      },
    ],
    exercises: [
      { id: 'yo-hablo', prompt: 'Yo ____ español.', en: 'I speak Spanish. (hablar)', answer: 'hablo', options: ['hablo', 'hablas', 'habla'], why: 'With yo, -ar verbs end in -o.' },
      { id: 'tu-trabajas', prompt: 'Tú ____ mucho.', en: 'You work a lot. (trabajar)', answer: 'trabajas', options: ['trabajo', 'trabajas', 'trabaja'], why: 'With tú, -ar verbs end in -as.' },
      { id: 'ana-compra', prompt: 'Ana ____ pan.', en: 'Ana buys bread. (comprar)', answer: 'compra', options: ['compro', 'compra', 'compran'], why: 'Ana is “she”, so the ending is -a.' },
      { id: 'nosotros-escuchamos', prompt: 'Nosotros ____ música.', en: 'We listen to music. (escuchar)', answer: 'escuchamos', options: ['escuchan', 'escuchamos', 'escucho'], why: 'With nosotros, -ar verbs end in -amos.' },
      { id: 'ellos-necesitan', prompt: 'Ellos ____ dinero.', en: 'They need money. (necesitar)', answer: 'necesitan', options: ['necesita', 'necesitamos', 'necesitan'], why: 'With ellos, -ar verbs end in -an.' },
      { id: 'usted-habla', prompt: '¿Usted ____ inglés?', en: 'Do you speak English? (formal)', answer: 'habla', options: ['hablas', 'habla', 'hablan'], why: 'Usted uses the same ending as he and she: -a.' },
      { id: 'who', prompt: '____ trabajamos aquí.', en: 'We work here.', answer: 'Nosotros', options: ['Yo', 'Nosotros', 'Ellos'], why: 'The ending -amos always means we.' },
      { id: 'luis-y-ana', prompt: 'Luis y Ana ____ la casa.', en: 'Luis and Ana clean the house. (limpiar)', answer: 'limpian', options: ['limpia', 'limpian', 'limpiamos'], why: 'Luis and Ana means they, so -an.' },
      { id: 'yo-estudio', prompt: '____ por la noche.', en: 'I study at night. (estudiar)', answer: 'Estudio', options: ['Estudio', 'Estudias', 'Estudia'], why: 'The -o ending already means I, so yo is not needed.' },
      { id: 'speaking', prompt: 'Marta ____ con Luis.', en: 'Marta is speaking with Luis. (hablar)', answer: 'habla', options: ['habla', 'es habla', 'hablo'], why: 'Habla can mean “speaks” or “is speaking”. No extra “is” is needed.' },
      { id: 'type-trabajo', prompt: 'Yo ____ en Madrid.', en: 'I work in Madrid. (trabajar)', answer: 'trabajo', why: 'Remove -ar and add -o for yo.' },
      { id: 'type-hablas', prompt: '¿Tú ____ español?', en: 'Do you speak Spanish? (hablar)', answer: 'hablas', why: 'Remove -ar and add -as for tú.' },
      { id: 'type-escucha', prompt: 'Mi padre ____ la radio.', en: 'My father listens to the radio. (escuchar)', answer: 'escucha', why: 'Mi padre is “he”, so add -a.' },
      { id: 'type-necesitamos', prompt: 'Nosotros ____ un coche.', en: 'We need a car. (necesitar)', answer: 'necesitamos', why: 'Remove -ar and add -amos for nosotros.' },
      { id: 'type-compran', prompt: 'Ellas ____ flores.', en: 'They buy flowers. (comprar)', answer: 'compran', why: 'Remove -ar and add -an for ellas.' },
      { id: 'type-limpio', prompt: 'Yo ____ la cocina.', en: 'I clean the kitchen. (limpiar)', answer: 'limpio', why: 'Remove -ar and add -o for yo.' },
    ],
  },
  {
    id: 'er-ir-verbs',
    title: 'Regular -er and -ir verbs',
    subtitle: 'Comer, vivir and friends',
    // “como” is left out: in real sentences it usually means “like” or “as”.
    libraryWords: ['comes', 'come', 'comemos', 'comen', 'vivo', 'vives', 'vive', 'vivimos', 'viven', 'creo', 'crees', 'cree', 'creemos', 'creen'],
    cards: [
      {
        title: 'The -er endings',
        body: 'These work like -ar verbs, but with e instead of a. The yo form still ends in -o. In Spain, vosotros takes -éis: coméis.',
        examples: [
          { es: 'yo com**o**', en: 'I eat' },
          { es: 'tú com**es**', en: 'you eat' },
          { es: 'él, ella, usted com**e**', en: 'he, she eats / you eat (formal)' },
          { es: 'nosotros com**emos**', en: 'we eat' },
          { es: 'ellos, ustedes com**en**', en: 'they eat / you all eat' },
        ],
      },
      {
        title: 'The -ir endings',
        body: 'Good news: they are the same as -er verbs, except for nosotros, which uses -imos. In Spain, vosotros takes -ís: vivís.',
        examples: [
          { es: 'yo viv**o**', en: 'I live' },
          { es: 'tú viv**es**', en: 'you live' },
          { es: 'ella viv**e**', en: 'she lives' },
          { es: 'nosotros viv**imos**', en: 'we live' },
          { es: 'ellos viv**en**', en: 'they live' },
        ],
      },
      {
        title: 'Useful verbs to try',
        body: 'Beber (to drink), leer (to read), comprender (to understand), escribir (to write) and abrir (to open) all follow these patterns.',
        examples: [
          { es: 'Beb**o** agua.', en: 'I drink water.' },
          { es: '¿Comprend**es**?', en: 'Do you understand?' },
          { es: 'Ana escrib**e** un libro.', en: 'Ana is writing a book.' },
        ],
      },
    ],
    exercises: [
      { id: 'yo-como', prompt: 'Yo ____ pan.', en: 'I eat bread. (comer)', answer: 'como', options: ['como', 'comes', 'come'], why: 'With yo, the ending is -o.' },
      { id: 'tu-bebes', prompt: 'Tú ____ café.', en: 'You drink coffee. (beber)', answer: 'bebes', options: ['bebas', 'bebes', 'bebe'], why: 'Beber is an -er verb, so tú takes -es.' },
      { id: 'ana-vive', prompt: 'Ana ____ en México.', en: 'Ana lives in Mexico. (vivir)', answer: 'vive', options: ['vivo', 'viva', 'vive'], why: 'Vivir is an -ir verb, so “she” takes -e.' },
      { id: 'nosotros-vivimos', prompt: 'Nosotros ____ aquí.', en: 'We live here. (vivir)', answer: 'vivimos', options: ['vivemos', 'vivimos', 'viven'], why: 'With nosotros, -ir verbs end in -imos.' },
      { id: 'nosotros-comemos', prompt: 'Nosotros ____ en casa.', en: 'We eat at home. (comer)', answer: 'comemos', options: ['comemos', 'comimos', 'comamos'], why: 'With nosotros, -er verbs end in -emos.' },
      { id: 'ellos-escriben', prompt: 'Ellos ____ una carta.', en: 'They write a letter. (escribir)', answer: 'escriben', options: ['escriban', 'escriben', 'escribe'], why: 'With ellos, -ir verbs end in -en.' },
      { id: 'ellos-leen', prompt: 'Mis hijos ____ mucho.', en: 'My children read a lot. (leer)', answer: 'leen', options: ['lee', 'leen', 'leemos'], why: 'Mis hijos is “they”, so -en.' },
      { id: 'usted-comprende', prompt: '¿Usted ____?', en: 'Do you understand? (formal) (comprender)', answer: 'comprende', options: ['comprendes', 'comprende', 'comprenden'], why: 'Usted uses the same ending as he and she: -e.' },
      { id: 'luis-abre', prompt: 'Luis ____ la puerta.', en: 'Luis opens the door. (abrir)', answer: 'abre', options: ['abra', 'abre', 'abren'], why: 'Abrir is an -ir verb, so “he” takes -e.' },
      { id: 'yo-escribo', prompt: '____ un libro.', en: 'I am writing a book. (escribir)', answer: 'Escribo', options: ['Escribo', 'Escribe', 'Escribes'], why: 'The -o ending means I.' },
      { id: 'type-vivo', prompt: 'Yo ____ en España.', en: 'I live in Spain. (vivir)', answer: 'vivo', why: 'Remove -ir and add -o for yo.' },
      { id: 'type-comes', prompt: '¿Tú ____ carne?', en: 'Do you eat meat? (comer)', answer: 'comes', why: 'Remove -er and add -es for tú.' },
      { id: 'type-bebe', prompt: 'El gato ____ leche.', en: 'The cat drinks milk. (beber)', answer: 'bebe', why: 'The cat is one animal, so add -e.' },
      { id: 'type-escribimos', prompt: 'Nosotros ____ en español.', en: 'We write in Spanish. (escribir)', answer: 'escribimos', why: 'With nosotros, -ir verbs take -imos.' },
      { id: 'type-bebemos', prompt: 'Nosotros ____ agua.', en: 'We drink water. (beber)', answer: 'bebemos', why: 'With nosotros, -er verbs take -emos.' },
      { id: 'type-viven', prompt: 'Mis amigos ____ en Madrid.', en: 'My friends live in Madrid. (vivir)', answer: 'viven', why: 'Mis amigos is “they”, so add -en.' },
    ],
  },
  {
    id: 'questions-gustar',
    title: 'No, questions and gustar',
    subtitle: 'Say no, ask things, say what you like',
    libraryWords: ['gusta', 'gustan', 'qué', 'quién', 'dónde', 'cuándo', 'cómo'],
    cards: [
      {
        title: 'Saying no',
        body: 'Put no right before the verb. There is no word for “don’t”. To answer “No, I don’t…”, say no twice.',
        examples: [
          { es: '**No** hablo inglés.', en: 'I don’t speak English.' },
          { es: '**No**, **no** tengo coche.', en: 'No, I don’t have a car.' },
        ],
      },
      {
        title: 'Question words',
        body: 'Question words always carry an accent. The verb comes right after them. Por qué (two words) asks why; porque (one word) means because.',
        examples: [
          { es: '¿**Qué** comes?', en: 'What are you eating?' },
          { es: '¿**Quién** es?', en: 'Who is it?' },
          { es: '¿**Dónde** vives?', en: 'Where do you live?' },
          { es: '¿**Cuándo** trabajas?', en: 'When do you work?' },
          { es: '¿**Por qué** no comes?', en: 'Why aren’t you eating?' },
        ],
      },
      {
        title: 'Gustar works backwards',
        body: 'Me gusta el café really says “coffee is pleasing to me”. So the verb matches the thing you like: gusta for one thing or an action, gustan for several things.',
        examples: [
          { es: 'Me gust**a** el café.', en: 'I like coffee.' },
          { es: 'Me gust**a** leer.', en: 'I like reading.' },
          { es: 'Me gust**an** los perros.', en: 'I like dogs.' },
        ],
      },
      {
        title: 'Who likes it?',
        body: 'The small word before gusta shows the person. For no, put no in front of it.',
        examples: [
          { es: '**me** gusta / **te** gusta', en: 'I like / you like' },
          { es: '**le** gusta', en: 'he, she likes / you like (formal)' },
          { es: '**nos** gusta / **les** gusta', en: 'we like / they, you all like' },
          { es: '**No** me gusta.', en: 'I don’t like it.' },
        ],
      },
    ],
    exercises: [
      { id: 'no-hablo', prompt: '____', en: 'I don’t speak English.', answer: 'No hablo inglés.', options: ['No hablo inglés.', 'Hablo no inglés.'], why: 'No goes right before the verb.' },
      { id: 'donde', prompt: '¿____ vives?', en: 'Where do you live?', answer: 'Dónde', options: ['Dónde', 'Cuándo', 'Quién'], why: 'Dónde means where.' },
      { id: 'quien', prompt: '¿____ es ella?', en: 'Who is she?', answer: 'Quién', options: ['Qué', 'Quién', 'Dónde'], why: 'Quién means who.' },
      { id: 'por-que', prompt: '¿____ estudias español?', en: 'Why do you study Spanish?', answer: 'Por qué', options: ['Por qué', 'Porque', 'Qué'], why: 'Por qué, two words with an accent, asks why. Porque means because.' },
      { id: 'cuando', prompt: '¿____ trabajas?', en: 'When do you work?', answer: 'Cuándo', options: ['Cómo', 'Cuándo', 'Dónde'], why: 'Cuándo means when.' },
      { id: 'gusta-cafe', prompt: 'Me ____ el café.', en: 'I like coffee.', answer: 'gusta', options: ['gusto', 'gusta', 'gustan'], why: 'Coffee is one thing, so gusta.' },
      { id: 'gustan-perros', prompt: 'Me ____ los perros.', en: 'I like dogs.', answer: 'gustan', options: ['gusto', 'gusta', 'gustan'], why: 'Dogs are plural, so gustan.' },
      { id: 'te-gusta', prompt: '¿____ gusta la música?', en: 'Do you like music? (to a friend)', answer: 'Te', options: ['Me', 'Te', 'Le'], why: 'Te gusta means you like.' },
      { id: 'le-gusta', prompt: 'A Ana ____ gusta leer.', en: 'Ana likes reading.', answer: 'le', options: ['le', 'la', 'te'], why: 'For he or she, use le.' },
      { id: 'no-me-gusta', prompt: '____', en: 'I don’t like fish.', answer: 'No me gusta el pescado.', options: ['No me gusta el pescado.', 'Me no gusta el pescado.'], why: 'No goes before me.' },
      { id: 'type-que', prompt: '¿____ comes?', en: 'What are you eating?', answer: 'qué', why: 'Qué means what.' },
      { id: 'type-donde', prompt: '¿____ está el baño?', en: 'Where is the bathroom?', answer: 'dónde', why: 'Dónde means where.' },
      { id: 'type-no', prompt: 'Yo ____ tengo coche.', en: 'I don’t have a car.', answer: 'no', why: 'Just put no before the verb.' },
      { id: 'type-gusta', prompt: 'Me ____ bailar.', en: 'I like dancing.', answer: 'gusta', why: 'An action counts as one thing, so gusta.' },
      { id: 'type-gustan', prompt: 'Me ____ las flores.', en: 'I like flowers.', answer: 'gustan', why: 'Flowers are plural, so gustan.' },
      { id: 'type-nos', prompt: '____ gusta la playa.', en: 'We like the beach.', answer: 'nos', why: 'Nos gusta means we like.' },
    ],
  },
  {
    id: 'ir-a',
    title: 'Ir a: the easy future',
    subtitle: 'Say what you are going to do',
    libraryWords: ['voy', 'vas', 'va', 'vamos', 'vais', 'van'],
    cards: [
      {
        title: 'The forms of ir',
        body: 'Ir means “to go”. It looks nothing like its forms, so learn them by heart. In Spain you will also hear vosotros vais.',
        examples: [
          { es: 'yo **voy**', en: 'I go' },
          { es: 'tú **vas**', en: 'you go' },
          { es: 'él, ella, usted **va**', en: 'he, she goes / you go (formal)' },
          { es: 'nosotros **vamos**', en: 'we go' },
          { es: 'ellos, ustedes **van**', en: 'they go / you all go' },
        ],
      },
      {
        title: 'Going to a place',
        body: 'Use a for “to”. When a meets el, they join into al. A la stays as two words.',
        examples: [
          { es: 'Voy **a** Madrid.', en: 'I am going to Madrid.' },
          { es: 'Voy **al** parque.', en: 'I am going to the park.' },
          { es: 'Voy **a la** playa.', en: 'I am going to the beach.' },
        ],
      },
      {
        title: 'Going to do something',
        body: 'Use a form of ir, then a, then the basic form of the verb. Only ir changes; the second verb keeps its -ar, -er or -ir.',
        examples: [
          { es: '**Voy a comer**.', en: 'I am going to eat.' },
          { es: '¿**Vas a trabajar** mañana?', en: 'Are you going to work tomorrow?' },
          { es: '**No vamos a salir**.', en: 'We are not going to go out.' },
        ],
      },
    ],
    exercises: [
      { id: 'yo-voy', prompt: 'Yo ____ a Madrid.', en: 'I am going to Madrid.', answer: 'voy', options: ['voy', 'vas', 'va'], why: 'Yo goes with voy.' },
      { id: 'tu-vas', prompt: '¿Tú ____ a la playa?', en: 'Are you going to the beach?', answer: 'vas', options: ['voy', 'vas', 'van'], why: 'Tú goes with vas.' },
      { id: 'al-parque', prompt: 'Voy ____ parque.', en: 'I am going to the park.', answer: 'al', options: ['a el', 'al', 'a la'], why: 'Parque is masculine, and a + el joins into al.' },
      { id: 'a-la-playa', prompt: 'Vamos ____ playa.', en: 'We are going to the beach.', answer: 'a la', options: ['al', 'a la', 'a'], why: 'Playa is feminine, and a la stays as two words.' },
      { id: 'voy-a-comer', prompt: 'Voy a ____.', en: 'I am going to eat.', answer: 'comer', options: ['como', 'comer', 'come'], why: 'After ir a, the verb keeps its basic form.' },
      { id: 'missing-a', prompt: 'Ana va ____ estudiar.', en: 'Ana is going to study.', answer: 'a', options: ['a', 'de', 'en'], why: 'The pattern is ir + a + verb.' },
      { id: 'ellos-van', prompt: 'Ellos ____ a bailar.', en: 'They are going to dance.', answer: 'van', options: ['va', 'vamos', 'van'], why: 'Ellos goes with van.' },
      { id: 'luis-va', prompt: 'Luis ____ a llamar.', en: 'Luis is going to call.', answer: 'va', options: ['voy', 'va', 'van'], why: 'Luis is “he”, so va.' },
      { id: 'no-voy', prompt: '____', en: 'I am not going to work.', answer: 'No voy a trabajar.', options: ['No voy a trabajar.', 'Voy no a trabajar.', 'No voy trabajar.'], why: 'No goes before voy, and you still need a.' },
      { id: 'nosotros-vamos', prompt: 'Nosotros ____ a ver una película.', en: 'We are going to watch a film.', answer: 'vamos', options: ['vamos', 'van', 'voy'], why: 'Nosotros goes with vamos.' },
      { id: 'type-voy', prompt: 'Yo ____ a dormir.', en: 'I am going to sleep.', answer: 'voy', why: 'Yo goes with voy.' },
      { id: 'type-vas', prompt: '¿Qué ____ a hacer?', en: 'What are you going to do? (to a friend)', answer: 'vas', why: 'You, to a friend, is tú, so vas.' },
      { id: 'type-vamos', prompt: 'Nosotros ____ a comer.', en: 'We are going to eat.', answer: 'vamos', why: 'Nosotros goes with vamos.' },
      { id: 'type-van', prompt: 'Mis padres ____ a viajar.', en: 'My parents are going to travel.', answer: 'van', why: 'Mis padres is “they”, so van.' },
      { id: 'type-al', prompt: 'Voy ____ cine.', en: 'I am going to the cinema. (el cine)', answer: 'al', why: 'A + el joins into al.' },
      { id: 'type-vivir', prompt: 'Voy a ____ en España.', en: 'I am going to live in Spain. (vivir)', answer: 'vivir', why: 'After ir a, the verb keeps its basic form.' },
    ],
  },
];

export function getLesson(id: string): GrammarLesson | undefined {
  return GRAMMAR_LESSONS.find((lesson) => lesson.id === id);
}
