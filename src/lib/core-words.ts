/**
 * The 500 most useful everyday words, in learning order. One word per line:
 * word | meaning | example | meaning of the example. Nouns carry their article.
 * Except for verbs, the example contains the word exactly as listed, so reviews
 * can turn it into a fill-in-the-blank card.
 */
export interface CoreTopic {
  title: string;
  /** Part of speech for words without an article. */
  pos: string;
  words: string;
}

export const CORE_TOPICS: CoreTopic[] = [
  {
    title: 'First words',
    pos: '',
    words: `
hola|hello|Hola, soy Ana.|Hello, I am Ana.
adiós|goodbye|Adiós, hasta mañana.|Goodbye, see you tomorrow.
sí|yes|Sí, quiero café.|Yes, I want coffee.
no|no, not|No tengo tiempo.|I don't have time.
por favor|please|Un café, por favor.|A coffee, please.
gracias|thank you|Muchas gracias.|Thank you very much.
de nada|you're welcome|De nada, Ana.|You're welcome, Ana.
perdón|sorry, excuse me|Perdón, ¿dónde está el baño?|Excuse me, where is the bathroom?
lo siento|I'm sorry|Lo siento, no puedo.|I'm sorry, I can't.
buenos días|good morning|Buenos días, señora.|Good morning, madam.
buenas tardes|good afternoon|Buenas tardes, Pablo.|Good afternoon, Pablo.
buenas noches|good night|Buenas noches, mamá.|Good night, Mum.
hasta luego|see you later|Hasta luego, chicos.|See you later, guys.
vale|okay|Vale, vamos.|Okay, let's go.
claro|of course|Claro, no hay problema.|Of course, no problem.
bien|well, fine|Estoy bien.|I am fine.
mal|badly, not well|Hoy estoy mal.|I'm not well today.
muy|very|Es muy bueno.|It is very good.
mucho|a lot, much|Te quiero mucho.|I love you a lot.
poco|little, not much|Hablo poco español.|I speak little Spanish.
más|more|Quiero más pan.|I want more bread.
menos|less|Ahora trabajo menos.|I work less now.
también|also, too|Yo también.|Me too.
aquí|here|Estoy aquí.|I am here.
allí|there|El hotel está allí.|The hotel is there.`,
  },
  {
    title: 'People',
    pos: '',
    words: `
yo|I|Yo soy Marta.|I am Marta.
tú|you (a friend)|¿Y tú?|And you?
él|he|Él es mi amigo.|He is my friend.
ella|she|Ella es de Madrid.|She is from Madrid.
usted|you (polite)|¿Usted es el médico?|Are you the doctor?
nosotros|we|Nosotros vivimos aquí.|We live here.
ellos|they|Ellos son de España.|They are from Spain.
la persona|person|Es una buena persona.|He is a good person.
la gente|people|Hay mucha gente.|There are a lot of people.
el hombre|man|El hombre es alto.|The man is tall.
la mujer|woman|La mujer lee un libro.|The woman is reading a book.
el niño|boy, child|El niño duerme.|The boy is sleeping.
la niña|girl, child|La niña tiene cinco años.|The girl is five years old.
el chico|boy, guy|El chico es simpático.|The guy is nice.
la chica|girl, young woman|La chica habla español.|The girl speaks Spanish.
el amigo|friend (male)|Pablo es mi amigo.|Pablo is my friend.
la amiga|friend (female)|Ana es mi amiga.|Ana is my friend.
el nombre|name|Mi nombre es Luis.|My name is Luis.
el señor|man, Mr|El señor García está aquí.|Mr García is here.
la señora|lady, Mrs|La señora vive aquí.|The lady lives here.
mi|my|Es mi casa.|It is my house.
tu|your|¿Es tu coche?|Is it your car?
su|his, her, their|Es su madre.|It is her mother.
nuestro|our|Es nuestro perro.|It is our dog.
alguien|someone|Hay alguien en la puerta.|There is someone at the door.`,
  },
  {
    title: 'Small words',
    pos: '',
    words: `
y|and|Ana y Pablo están aquí.|Ana and Pablo are here.
o|or|¿Té o café?|Tea or coffee?
pero|but|Es caro, pero bueno.|It is expensive but good.
con|with|Café con leche, por favor.|Coffee with milk, please.
sin|without|Café sin leche, por favor.|Coffee without milk, please.
en|in, on, at|Vivo en Madrid.|I live in Madrid.
de|of, from|Soy de Francia.|I am from France.
a|to|Voy a casa.|I am going home.
para|for, in order to|Es para ti.|It is for you.
por|for, because of, through|Gracias por la ayuda.|Thanks for the help.
porque|because|Como porque tengo hambre.|I am eating because I am hungry.
si|if|Si quieres, vamos.|If you want, let's go.
cuando|when|Cuando llueve, estoy en casa.|When it rains, I am at home.
como|like, as|Es alto como su padre.|He is tall like his father.
que|that|Creo que es verdad.|I think that it is true.
este|this|Este libro es bueno.|This book is good.
ese|that|Ese coche es rápido.|That car is fast.
otro|another, other|Quiero otro café.|I want another coffee.
todo|everything, all|Todo está bien.|Everything is fine.
algo|something|¿Quieres algo?|Do you want something?
nada|nothing|No veo nada.|I see nothing.
solo|only, alone|Solo tengo cinco euros.|I only have five euros.
ya|already, now|Ya está.|It is done already.
todavía|still, yet|Todavía estoy aquí.|I am still here.
entonces|then, so|Entonces, ¿vamos?|So, shall we go?`,
  },
  {
    title: 'Everyday verbs',
    pos: 'verb',
    words: `
ser|to be (what something is)|Quiero ser médico.|I want to be a doctor.
estar|to be (where, how)|Quiero estar en casa.|I want to be at home.
tener|to have|Tengo un hermano.|I have a brother.
hacer|to do, to make|¿Qué haces?|What are you doing?
ir|to go|Quiero ir a la playa.|I want to go to the beach.
querer|to want, to love|Quiero agua.|I want water.
poder|can, to be able to|No puedo dormir.|I can't sleep.
decir|to say, to tell|¿Qué dices?|What are you saying?
saber|to know (a fact)|No sé.|I don't know.
ver|to see, to watch|Quiero ver una película.|I want to watch a film.
dar|to give|Te doy mi número.|I'll give you my number.
venir|to come|¿Vienes con nosotros?|Are you coming with us?
hablar|to speak, to talk|Quiero hablar español.|I want to speak Spanish.
comer|to eat|Vamos a comer.|Let's eat.
beber|to drink|¿Qué quieres beber?|What do you want to drink?
vivir|to live|Vivo en Madrid.|I live in Madrid.
trabajar|to work|Trabajo en casa.|I work at home.
dormir|to sleep|Necesito dormir.|I need to sleep.
comprar|to buy|Tengo que comprar pan.|I have to buy bread.
necesitar|to need|Necesito ayuda.|I need help.
gustar|to like, to please|Me gusta el café.|I like coffee.
mirar|to look at|Mira la foto.|Look at the photo.
escuchar|to listen|Escucho música.|I listen to music.
leer|to read|Me gusta leer.|I like to read.
escribir|to write|Escribo una carta.|I am writing a letter.`,
  },
  {
    title: 'Food and drink',
    pos: '',
    words: `
el agua|water|Quiero un vaso de agua.|I want a glass of water.
el pan|bread|El pan está en la mesa.|The bread is on the table.
la leche|milk|Bebo leche fría.|I drink cold milk.
el café|coffee|Un café, por favor.|A coffee, please.
el té|tea|El té está caliente.|The tea is hot.
el vino|wine|El vino es de España.|The wine is from Spain.
la cerveza|beer|Quiero una cerveza.|I want a beer.
el zumo|juice|Un zumo de naranja.|An orange juice.
la carne|meat|No como carne.|I don't eat meat.
el pollo|chicken|El pollo está muy bueno.|The chicken is very good.
el pescado|fish (to eat)|Hoy hay pescado.|There is fish today.
el huevo|egg|Como un huevo.|I am eating an egg.
el queso|cheese|Me gusta el queso.|I like cheese.
el arroz|rice|El arroz con pollo es bueno.|Rice with chicken is good.
la patata|potato|Una patata grande.|A big potato.
la verdura|vegetables|La verdura es sana.|Vegetables are healthy.
la fruta|fruit|Compro fruta en el mercado.|I buy fruit at the market.
la manzana|apple|La manzana es roja.|The apple is red.
la naranja|orange|Quiero una naranja.|I want an orange.
el tomate|tomato|Quiero pan con tomate.|I want bread with tomato.
el azúcar|sugar|Bebo café sin azúcar.|I drink coffee without sugar.
la sal|salt|Falta sal.|It needs salt.
la comida|food, lunch|La comida está lista.|The food is ready.
el desayuno|breakfast|El desayuno es a las ocho.|Breakfast is at eight.
la cena|dinner|La cena es a las nueve.|Dinner is at nine.`,
  },
  {
    title: 'At home',
    pos: '',
    words: `
la casa|house, home|Mi casa es pequeña.|My house is small.
el piso|flat|Vivo en un piso.|I live in a flat.
la habitación|room, bedroom|La habitación es grande.|The room is big.
la cocina|kitchen|Mamá está en la cocina.|Mum is in the kitchen.
el baño|bathroom|¿Dónde está el baño?|Where is the bathroom?
la puerta|door|La puerta está abierta.|The door is open.
la ventana|window|Abre la ventana.|Open the window.
la mesa|table|La mesa es nueva.|The table is new.
la silla|chair|La silla es vieja.|The chair is old.
la cama|bed|El gato está en la cama.|The cat is on the bed.
el sofá|sofa|Duermo en el sofá.|I sleep on the sofa.
la llave|key|No tengo la llave.|I don't have the key.
la luz|light|No hay luz.|There is no light.
el suelo|floor|El suelo está limpio.|The floor is clean.
la pared|wall|La pared es blanca.|The wall is white.
la escalera|stairs, ladder|La escalera es larga.|The staircase is long.
el jardín|garden|Hay flores en el jardín.|There are flowers in the garden.
la nevera|fridge|La leche está en la nevera.|The milk is in the fridge.
el vaso|glass|Quiero un vaso de leche.|I want a glass of milk.
el plato|plate, dish|El plato está sucio.|The plate is dirty.
el cuchillo|knife|Necesito un cuchillo.|I need a knife.
el tenedor|fork|El tenedor está en la mesa.|The fork is on the table.
la cuchara|spoon|Quiero una cuchara.|I want a spoon.
la botella|bottle|Compro una botella de agua.|I am buying a bottle of water.
la ducha|shower|Ana está en la ducha.|Ana is in the shower.`,
  },
  {
    title: 'Time',
    pos: '',
    words: `
hoy|today|Hoy trabajo.|I work today.
mañana|tomorrow, morning|Mañana voy a Madrid.|Tomorrow I am going to Madrid.
ayer|yesterday|Ayer comí pizza.|Yesterday I ate pizza.
ahora|now|Ahora no puedo.|I can't now.
el día|day|Es un buen día.|It is a good day.
la noche|night|La noche es larga.|The night is long.
la tarde|afternoon, evening|Trabajo por la tarde.|I work in the afternoon.
la semana|week|Paso una semana en Barcelona.|I am spending a week in Barcelona.
el mes|month|El mes tiene treinta días.|The month has thirty days.
el año|year|Vivo aquí desde hace un año.|I have lived here for a year.
la hora|hour, time|¿Qué hora es?|What time is it?
el minuto|minute|Espera un minuto.|Wait a minute.
siempre|always|Siempre desayuno café.|I always have coffee for breakfast.
nunca|never|Nunca bebo vino.|I never drink wine.
a veces|sometimes|A veces cocino.|Sometimes I cook.
antes|before, earlier|Hoy llego antes.|I am arriving earlier today.
después|after, later|Hablamos después.|We'll talk later.
pronto|soon|Vuelvo pronto.|I'll be back soon.
lunes|Monday|Trabajo el lunes.|I work on Monday.
martes|Tuesday|Hoy es martes.|Today is Tuesday.
miércoles|Wednesday|El miércoles no trabajo.|I don't work on Wednesday.
jueves|Thursday|Mañana es jueves.|Tomorrow is Thursday.
viernes|Friday|¡Por fin es viernes!|It is finally Friday!
sábado|Saturday|El sábado hay fiesta.|There is a party on Saturday.
domingo|Sunday|El domingo descanso.|I rest on Sunday.`,
  },
  {
    title: 'Numbers',
    pos: 'number',
    words: `
uno|one|Uno más, por favor.|One more, please.
dos|two|Tengo dos gatos.|I have two cats.
tres|three|Somos tres.|There are three of us.
cuatro|four|La mesa es para cuatro.|The table is for four.
cinco|five|Son cinco euros.|That is five euros.
seis|six|Hay seis huevos.|There are six eggs.
siete|seven|La semana tiene siete días.|The week has seven days.
ocho|eight|Son las ocho.|It is eight o'clock.
nueve|nine|Trabajo a las nueve.|I work at nine.
diez|ten|Cuesta diez euros.|It costs ten euros.
once|eleven|Mi hijo tiene once años.|My son is eleven.
doce|twelve|El año tiene doce meses.|The year has twelve months.
trece|thirteen|Vivo en el número trece.|I live at number thirteen.
catorce|fourteen|Ella tiene catorce años.|She is fourteen.
quince|fifteen|Espero quince minutos.|I wait fifteen minutes.
veinte|twenty|Tengo veinte euros.|I have twenty euros.
treinta|thirty|Hoy hay treinta grados.|It is thirty degrees today.
cuarenta|forty|Mi tío tiene cuarenta años.|My uncle is forty.
cincuenta|fifty|Son cincuenta euros.|That is fifty euros.
sesenta|sixty|Una hora tiene sesenta minutos.|An hour has sixty minutes.
setenta|seventy|Mi abuela tiene setenta años.|My grandmother is seventy.
ochenta|eighty|El hotel cuesta ochenta euros.|The hotel costs eighty euros.
noventa|ninety|Son noventa minutos.|It is ninety minutes.
cien|a hundred|Hay cien personas.|There are a hundred people.
mil|a thousand|Cuesta mil euros.|It costs a thousand euros.`,
  },
  {
    title: 'Describing things',
    pos: 'adjective',
    words: `
bueno|good|El café es bueno.|The coffee is good.
malo|bad|El tiempo es malo.|The weather is bad.
grande|big|La casa es grande.|The house is big.
pequeño|small|El perro es pequeño.|The dog is small.
nuevo|new|El coche es nuevo.|The car is new.
viejo|old|El libro es viejo.|The book is old.
joven|young|Mi hermano es joven.|My brother is young.
bonito|pretty, nice|El vestido es bonito.|The dress is pretty.
feo|ugly|El sofá es feo.|The sofa is ugly.
fácil|easy|El examen es fácil.|The exam is easy.
difícil|difficult|No es difícil.|It is not difficult.
caro|expensive|El hotel es caro.|The hotel is expensive.
barato|cheap|El mercado es barato.|The market is cheap.
caliente|hot|El té está caliente.|The tea is hot.
frío|cold|El café está frío.|The coffee is cold.
rápido|fast|El tren es rápido.|The train is fast.
lento|slow|El autobús es lento.|The bus is slow.
alto|tall, high|Mi padre es alto.|My father is tall.
bajo|short, low|El niño es bajo.|The boy is short.
largo|long|El viaje es largo.|The trip is long.
corto|short (not long)|El vestido es corto.|The dress is short.
feliz|happy|Estoy feliz.|I am happy.
triste|sad|¿Por qué estás triste?|Why are you sad?
cansado|tired|Pablo está cansado.|Pablo is tired.
importante|important|Es muy importante.|It is very important.`,
  },
  {
    title: 'Family',
    pos: '',
    words: `
la familia|family|Mi familia es grande.|My family is big.
la madre|mother|Mi madre se llama Rosa.|My mother is called Rosa.
el padre|father|Mi padre trabaja aquí.|My father works here.
el hermano|brother|Tengo un hermano.|I have a brother.
la hermana|sister|Mi hermana es joven.|My sister is young.
el hijo|son|Su hijo tiene dos años.|Her son is two.
la hija|daughter|Mi hija estudia mucho.|My daughter studies a lot.
el abuelo|grandfather|Mi abuelo vive en el pueblo.|My grandfather lives in the village.
la abuela|grandmother|Mi abuela cocina bien.|My grandmother cooks well.
el tío|uncle|Mi tío es médico.|My uncle is a doctor.
la tía|aunt|Mi tía vive en Sevilla.|My aunt lives in Seville.
el primo|cousin (male)|Mi primo es alto.|My cousin is tall.
la prima|cousin (female)|Mi prima viene hoy.|My cousin is coming today.
el marido|husband|Su marido es simpático.|Her husband is nice.
la esposa|wife|Mi esposa es profesora.|My wife is a teacher.
el novio|boyfriend|Su novio se llama Javi.|Her boyfriend is called Javi.
la novia|girlfriend|Mi novia es de Chile.|My girlfriend is from Chile.
el bebé|baby|El bebé duerme.|The baby is sleeping.
el vecino|neighbour|Mi vecino tiene un perro.|My neighbour has a dog.
el perro|dog|El perro es negro.|The dog is black.
el gato|cat|El gato está en casa.|The cat is at home.
los padres|parents|Mis padres viven aquí.|My parents live here.
el cumpleaños|birthday|Hoy es mi cumpleaños.|Today is my birthday.
la fiesta|party|La fiesta es el sábado.|The party is on Saturday.
el regalo|present, gift|Es un regalo para ti.|It is a present for you.`,
  },
  {
    title: 'More verbs',
    pos: 'verb',
    words: `
pensar|to think|Tengo que pensar.|I have to think.
creer|to believe, to think|Creo que sí.|I think so.
entender|to understand|No entiendo.|I don't understand.
conocer|to know (a person, a place)|¿Conoces a Marta?|Do you know Marta?
encontrar|to find|No puedo encontrar la llave.|I can't find the key.
buscar|to look for|Busco un hotel.|I am looking for a hotel.
esperar|to wait, to hope|Tienes que esperar aquí.|You have to wait here.
llamar|to call|Te llamo mañana.|I'll call you tomorrow.
llegar|to arrive|El tren llega a las seis.|The train arrives at six.
salir|to go out, to leave|¿Quieres salir hoy?|Do you want to go out today?
entrar|to go in, to enter|¿Puedo entrar?|Can I come in?
volver|to return, to come back|Quiero volver a casa.|I want to go back home.
poner|to put|Pon el libro aquí.|Put the book here.
tomar|to take, to have (a drink)|¿Quieres tomar un café?|Do you want to have a coffee?
llevar|to carry, to wear, to take|Llevo una camisa azul.|I am wearing a blue shirt.
abrir|to open|¿Puedes abrir la puerta?|Can you open the door?
cerrar|to close|Tengo que cerrar la ventana.|I have to close the window.
empezar|to start|La película empieza ahora.|The film starts now.
terminar|to finish|Quiero terminar hoy.|I want to finish today.
ayudar|to help|¿Me puedes ayudar?|Can you help me?
preguntar|to ask|Voy a preguntar.|I am going to ask.
pagar|to pay|¿Puedo pagar con tarjeta?|Can I pay by card?
aprender|to learn|Quiero aprender español.|I want to learn Spanish.
jugar|to play|Los niños juegan en la calle.|The children play in the street.
cocinar|to cook|No sé cocinar.|I can't cook.`,
  },
  {
    title: 'Town and travel',
    pos: '',
    words: `
la ciudad|city|La ciudad es bonita.|The city is pretty.
el pueblo|village, small town|Mi pueblo es pequeño.|My village is small.
la calle|street|La calle es larga.|The street is long.
la plaza|square|Hay un café en la plaza.|There is a café in the square.
la tienda|shop|La tienda está cerrada.|The shop is closed.
el supermercado|supermarket|Voy al supermercado.|I am going to the supermarket.
el mercado|market|El mercado abre a las ocho.|The market opens at eight.
el restaurante|restaurant|El restaurante es caro.|The restaurant is expensive.
el hotel|hotel|El hotel está cerca.|The hotel is nearby.
el banco|bank, bench|El banco cierra a las dos.|The bank closes at two.
el hospital|hospital|Ella trabaja en un hospital.|She works in a hospital.
la farmacia|pharmacy|¿Hay una farmacia aquí?|Is there a pharmacy here?
la estación|station|La estación está lejos.|The station is far away.
el aeropuerto|airport|Voy al aeropuerto.|I am going to the airport.
el tren|train|El tren sale a las diez.|The train leaves at ten.
el autobús|bus|Espero el autobús.|I am waiting for the bus.
el coche|car|Mi coche es rojo.|My car is red.
la bicicleta|bicycle|Voy en bicicleta.|I go by bicycle.
el avión|plane|El avión llega tarde.|The plane is arriving late.
el billete|ticket, banknote|Quiero un billete para Madrid.|I want a ticket to Madrid.
la maleta|suitcase|Mi maleta es azul.|My suitcase is blue.
el viaje|trip, journey|¡Buen viaje!|Have a good trip!
la playa|beach|Vamos a la playa.|Let's go to the beach.
el mapa|map|Necesito un mapa.|I need a map.
el país|country|España es un país bonito.|Spain is a beautiful country.`,
  },
  {
    title: 'Body and health',
    pos: 'adjective',
    words: `
la cabeza|head|Me duele la cabeza.|My head hurts.
la cara|face|Tiene la cara roja.|His face is red.
el ojo|eye|Me duele un ojo.|My eye hurts.
la nariz|nose|Tengo la nariz fría.|My nose is cold.
la boca|mouth|Abre la boca.|Open your mouth.
el diente|tooth|Me duele un diente.|My tooth hurts.
la oreja|ear|El gato tiene una oreja blanca.|The cat has one white ear.
el pelo|hair|Tiene el pelo negro.|She has black hair.
el cuello|neck|Me duele el cuello.|My neck hurts.
el brazo|arm|Me duele el brazo.|My arm hurts.
la mano|hand|Dame la mano.|Give me your hand.
el dedo|finger|Me duele el dedo.|My finger hurts.
la pierna|leg|Me duele la pierna.|My leg hurts.
el pie|foot|Me duele el pie.|My foot hurts.
la espalda|back|Me duele la espalda.|My back hurts.
el estómago|stomach|Me duele el estómago.|My stomach hurts.
el corazón|heart|Tiene un corazón grande.|She has a big heart.
el dolor|pain|Tengo dolor de cabeza.|I have a headache.
la fiebre|fever|El niño tiene fiebre.|The boy has a fever.
el médico|doctor|Necesito un médico.|I need a doctor.
la medicina|medicine|Tomo la medicina.|I take the medicine.
enfermo|ill|Hoy estoy enfermo.|I am ill today.
sano|healthy|El pescado es sano.|Fish is healthy.
el hambre|hunger|Tengo hambre.|I am hungry.
la sed|thirst|Tengo sed.|I am thirsty.`,
  },
  {
    title: 'Questions and places',
    pos: '',
    words: `
qué|what|¿Qué es esto?|What is this?
quién|who|¿Quién es?|Who is it?
dónde|where|¿Dónde vives?|Where do you live?
cuándo|when|¿Cuándo llegas?|When do you arrive?
cómo|how|¿Cómo estás?|How are you?
cuánto|how much|¿Cuánto cuesta?|How much does it cost?
cuál|which|¿Cuál quieres?|Which one do you want?
por qué|why|¿Por qué no?|Why not?
desde|from, since|Trabajo desde casa.|I work from home.
hasta|until|Trabajo hasta las seis.|I work until six.
entre|between|Está entre el banco y el hotel.|It is between the bank and the hotel.
sobre|on, about|El libro está sobre la mesa.|The book is on the table.
cerca|near|Vivo cerca.|I live nearby.
lejos|far|¿Está lejos?|Is it far?
dentro|inside|El gato está dentro.|The cat is inside.
fuera|outside|Los niños están fuera.|The children are outside.
arriba|up, upstairs|El baño está arriba.|The bathroom is upstairs.
abajo|down, downstairs|La cocina está abajo.|The kitchen is downstairs.
derecha|right|Está a la derecha.|It is on the right.
izquierda|left|Está a la izquierda.|It is on the left.
casi|almost|Son casi las dos.|It is almost two.
quizás|maybe|Quizás mañana.|Maybe tomorrow.
tampoco|neither, not either|Yo tampoco.|Me neither.
demasiado|too, too much|Es demasiado caro.|It is too expensive.
bastante|quite, enough|Es bastante fácil.|It is quite easy.`,
  },
  {
    title: 'Clothes and colours',
    pos: 'adjective',
    words: `
la ropa|clothes|Compro ropa nueva.|I am buying new clothes.
la camisa|shirt|La camisa es blanca.|The shirt is white.
la camiseta|T-shirt|Llevo una camiseta roja.|I am wearing a red T-shirt.
el pantalón|trousers|El pantalón es largo.|The trousers are long.
la falda|skirt|La falda es corta.|The skirt is short.
el vestido|dress|Me gusta tu vestido.|I like your dress.
el zapato|shoe|¿Dónde está mi zapato?|Where is my shoe?
el calcetín|sock|Falta un calcetín.|One sock is missing.
el abrigo|coat|Hace frío, lleva un abrigo.|It is cold, wear a coat.
la chaqueta|jacket|Mi chaqueta es negra.|My jacket is black.
el sombrero|hat|El hombre lleva un sombrero.|The man is wearing a hat.
el bolso|handbag|Mi bolso está aquí.|My bag is here.
las gafas|glasses|No veo sin gafas.|I can't see without glasses.
el reloj|watch, clock|Mi reloj es nuevo.|My watch is new.
el color|colour|¿De qué color es?|What colour is it?
rojo|red|El coche es rojo.|The car is red.
azul|blue|El mar es azul.|The sea is blue.
verde|green|El árbol es verde.|The tree is green.
amarillo|yellow|El sol es amarillo.|The sun is yellow.
negro|black|El gato es negro.|The cat is black.
blanco|white|El vino es blanco.|The wine is white.
gris|grey|El cielo está gris.|The sky is grey.
marrón|brown|El perro es marrón.|The dog is brown.
rosa|pink|El vestido es rosa.|The dress is pink.
oscuro|dark|Es un azul oscuro.|It is a dark blue.`,
  },
  {
    title: 'Even more verbs',
    pos: 'verb',
    words: `
sentir|to feel|Puedo sentir el frío.|I can feel the cold.
recordar|to remember|No puedo recordar su nombre.|I can't remember his name.
olvidar|to forget|No quiero olvidar esto.|I don't want to forget this.
perder|to lose, to miss|No quiero perder el tren.|I don't want to miss the train.
ganar|to win, to earn|Queremos ganar.|We want to win.
usar|to use|¿Puedo usar tu teléfono?|Can I use your phone?
cambiar|to change|Quiero cambiar de trabajo.|I want to change jobs.
seguir|to follow, to continue|Tenemos que seguir.|We have to continue.
dejar|to leave, to let|Puedes dejar la maleta aquí.|You can leave the suitcase here.
traer|to bring|¿Puedes traer pan?|Can you bring bread?
enseñar|to teach, to show|Te voy a enseñar la casa.|I am going to show you the house.
estudiar|to study|Tengo que estudiar.|I have to study.
viajar|to travel|Me gusta viajar.|I like to travel.
caminar|to walk|Vamos a caminar.|Let's walk.
correr|to run|No puedo correr.|I can't run.
conducir|to drive|¿Sabes conducir?|Can you drive?
nadar|to swim|Me gusta nadar.|I like to swim.
bailar|to dance|¿Quieres bailar?|Do you want to dance?
cantar|to sing|Ella canta muy bien.|She sings very well.
reír|to laugh|Me haces reír.|You make me laugh.
llorar|to cry|El bebé llora mucho.|The baby cries a lot.
limpiar|to clean|Tengo que limpiar la casa.|I have to clean the house.
lavar|to wash|Voy a lavar la ropa.|I am going to wash the clothes.
vender|to sell|Quiero vender mi coche.|I want to sell my car.
morir|to die|No quiero morir.|I don't want to die.`,
  },
  {
    title: 'Work and school',
    pos: '',
    words: `
el trabajo|work, job|Tengo mucho trabajo.|I have a lot of work.
la oficina|office|Estoy en la oficina.|I am at the office.
el jefe|boss|Mi jefe es simpático.|My boss is nice.
el compañero|colleague, classmate|Es mi compañero de trabajo.|He is my colleague.
la empresa|company|La empresa es grande.|The company is big.
la reunión|meeting|La reunión es a las tres.|The meeting is at three.
el ordenador|computer|Mi ordenador es lento.|My computer is slow.
el teléfono|telephone|¿Cuál es tu número de teléfono?|What is your phone number?
el móvil|mobile phone|¿Dónde está mi móvil?|Where is my mobile?
el correo|mail, email|Te escribo un correo.|I'll write you an email.
la escuela|school|Los niños van a la escuela.|The children go to school.
la universidad|university|Estudio en la universidad.|I study at the university.
el profesor|teacher|El profesor habla despacio.|The teacher speaks slowly.
el estudiante|student|Soy estudiante.|I am a student.
la clase|class|La clase empieza a las nueve.|The class starts at nine.
el libro|book|Leo un libro.|I am reading a book.
el cuaderno|notebook|Escribo en mi cuaderno.|I write in my notebook.
el bolígrafo|pen|¿Tienes un bolígrafo?|Do you have a pen?
el papel|paper|Necesito papel.|I need paper.
el examen|exam|Mañana tengo un examen.|I have an exam tomorrow.
la pregunta|question|Tengo una pregunta.|I have a question.
la respuesta|answer|No sé la respuesta.|I don't know the answer.
el idioma|language|El español es un idioma bonito.|Spanish is a beautiful language.
la palabra|word|No conozco esa palabra.|I don't know that word.
la frase|sentence|Escribe una frase.|Write a sentence.`,
  },
  {
    title: 'Nature and weather',
    pos: '',
    words: `
el tiempo|weather, time|Hoy hace buen tiempo.|The weather is good today.
el sol|sun|Hoy hace sol.|It is sunny today.
la lluvia|rain|No me gusta la lluvia.|I don't like the rain.
la nieve|snow|La nieve es blanca.|Snow is white.
el viento|wind|Hace mucho viento.|It is very windy.
la nube|cloud|Hay una nube en el cielo.|There is a cloud in the sky.
el cielo|sky|El cielo es azul.|The sky is blue.
el calor|heat|Hace mucho calor.|It is very hot.
el mar|sea|El mar está tranquilo.|The sea is calm.
el río|river|El río es largo.|The river is long.
la montaña|mountain|La montaña es alta.|The mountain is high.
el bosque|forest|Caminamos por el bosque.|We walk through the forest.
el árbol|tree|El árbol es muy viejo.|The tree is very old.
la flor|flower|Es una flor roja.|It is a red flower.
el animal|animal|¿Qué animal te gusta?|Which animal do you like?
el pájaro|bird|El pájaro canta.|The bird is singing.
el caballo|horse|El caballo es rápido.|The horse is fast.
el pez|fish (alive)|El pez vive en el agua.|The fish lives in the water.
la primavera|spring|Me gusta la primavera.|I like spring.
el verano|summer|En verano hace calor.|It is hot in summer.
el otoño|autumn|En otoño llueve mucho.|It rains a lot in autumn.
el invierno|winter|El invierno es frío.|Winter is cold.
el mundo|world|El mundo es grande.|The world is big.
la luna|moon|La luna está bonita hoy.|The moon is pretty today.
el fuego|fire|El fuego está caliente.|The fire is hot.`,
  },
  {
    title: 'Describing more',
    pos: 'adjective',
    words: `
abierto|open|El banco está abierto.|The bank is open.
cerrado|closed|El museo está cerrado.|The museum is closed.
lleno|full|El vaso está lleno.|The glass is full.
vacío|empty|El plato está vacío.|The plate is empty.
limpio|clean|El baño está limpio.|The bathroom is clean.
sucio|dirty|El suelo está sucio.|The floor is dirty.
fuerte|strong, loud|Mi hermano es fuerte.|My brother is strong.
débil|weak|Hoy estoy débil.|I am weak today.
rico|rich, tasty|El pollo está muy rico.|The chicken is very tasty.
pobre|poor|Es un país pobre.|It is a poor country.
simpático|nice, friendly|Tu amigo es simpático.|Your friend is nice.
inteligente|intelligent|Ella es muy inteligente.|She is very intelligent.
tranquilo|calm, quiet|Es un pueblo tranquilo.|It is a quiet village.
nervioso|nervous|Estoy nervioso.|I am nervous.
enfadado|angry|Mi padre está enfadado.|My father is angry.
contento|happy, pleased|Estoy contento con mi trabajo.|I am happy with my job.
ocupado|busy|Hoy estoy ocupado.|I am busy today.
libre|free|¿Estás libre mañana?|Are you free tomorrow?
seguro|sure, safe|¿Estás seguro?|Are you sure?
peligroso|dangerous|El río es peligroso.|The river is dangerous.
posible|possible|No es posible.|It is not possible.
diferente|different|Este café es diferente.|This coffee is different.
mismo|same|Es el mismo hombre.|It is the same man.
último|last|Es el último tren.|It is the last train.
primero|first|Yo soy el primero.|I am the first.`,
  },
  {
    title: 'Life and ideas',
    pos: '',
    words: `
la vida|life|La vida es bonita.|Life is beautiful.
la cosa|thing|Una cosa más.|One more thing.
el problema|problem|No hay problema.|There is no problem.
la idea|idea|Es una buena idea.|It is a good idea.
la verdad|truth|Quiero saber la verdad.|I want to know the truth.
el dinero|money|No tengo dinero.|I have no money.
el precio|price|El precio es alto.|The price is high.
la cuenta|bill, account|La cuenta, por favor.|The bill, please.
la película|film|La película es larga.|The film is long.
la serie|series, show|Veo una serie española.|I am watching a Spanish series.
la música|music|La música está muy alta.|The music is very loud.
la canción|song|Me gusta esta canción.|I like this song.
la foto|photo|Es una foto de mi familia.|It is a photo of my family.
el juego|game|Es un juego fácil.|It is an easy game.
el deporte|sport|Hago mucho deporte.|I do a lot of sport.
el fútbol|football|Me gusta el fútbol.|I like football.
la noticia|piece of news|Es una buena noticia.|It is good news.
la historia|story, history|Es una historia triste.|It is a sad story.
el amor|love|Es una canción de amor.|It is a love song.
la suerte|luck|¡Buena suerte!|Good luck!
el miedo|fear|Tengo miedo.|I am scared.
la ayuda|help|Gracias por tu ayuda.|Thanks for your help.
el lugar|place|Es un lugar bonito.|It is a pretty place.
el final|end|Me gusta el final.|I like the ending.
la vez|time, occasion|Una vez más.|One more time.`,
  },
];
