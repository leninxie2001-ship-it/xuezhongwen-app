import type { Course } from './data';

// Word pairs for "Who is the undercover", by course: alike enough to be confused, different enough to give clues about.
// Pairs with a word that is not in the word lists are left out when the game deals.
const LISTS: Record<Course, string> = {
  zh: `
狗,猫|爸爸,妈妈|儿子,女儿|老师,学生|老师,医生|茶,水|米饭,菜|桌子,椅子|电影,电视|学校,医院|今天,明天|饭店,商店|飞机,出租车|上午,下午|苹果,水果|电脑,电视
咖啡,茶|牛奶,水|哥哥,弟弟|姐姐,妹妹|丈夫,妻子|手机,电脑|手机,手表|跑步,游泳|西瓜,苹果|鸡蛋,牛奶|雪,下雨|教室,房间|报纸,书|船,飞机|机场,医院|考试,课
香蕉,苹果|葡萄,西瓜|裤子,裙子|衬衫,裙子|帽子,眼镜|啤酒,牛奶|蛋糕,面包|筷子,碗|盘子,碗|爷爷,奶奶|叔叔,阿姨|太阳,月亮|图书馆,学校|公园,花园|宾馆,饭店|超市,商店|鸟,鱼|马,狗|耳朵,鼻子|眼睛,耳朵|铅笔,筷子|冰箱,空调|厨房,洗手间|地图,字典|银行,超市|礼物,蛋糕|司机,经理|同事,同学|邻居,朋友|感冒,发烧|城市,国家|树,草|树,花|果汁,啤酒|糖,蛋糕|脸,头发|脚,腿|伞,帽子
饼干,面包|巧克力,糖|西红柿,苹果|狮子,老虎|警察,司机|护士,医生|律师,医生|演员,作者|沙发,椅子|毛巾,牙膏|袜子,鞋|钥匙,密码|镜子,窗户|乒乓球,羽毛球|网球,乒乓球|日记,信|杂志,报纸|小说,故事|海洋,河|森林,公园|京剧,音乐|加油站,银行|洗衣机,冰箱|寒假,周末|导游,司机|桥,路|饮料,果汁|汤,茶|盐,糖|硕士,博士|信用卡,人民币|签证,护照|瓶子,杯子|猪,马|饺子,蛋糕|约会,见面
公交车,出租车|自行车,公交车|地铁,公交车|火车,地铁|火车,飞机|唱,跳舞|牛,羊|鸡,鱼|春天,秋天|夏天,冬天|大熊猫,狗|猴子,大熊猫|相机,手机|箱子,包|包子,饺子|篮球,足球|床,沙发|手,脚|山,海|风,雨|太阳,星星|钢琴,吉他|兔子,猫|蛇,龙|牙刷,毛巾|笔,筷子
`,
  en: `
tea,coffee|milk,juice|water,milk|bread,rice|apple,vegetable|fish,meat|mother,father|brother,sister|son,daughter|husband,wife|teacher,student|teacher,doctor|bus,train|car,bus|plane,train|table,chair|bed,chair|door,window|house,hotel|hotel,hospital|school,hospital|book,paper|shirt,coat|hat,shoe|sun,rain|rain,snow|kitchen,bathroom|music,film|morning,night|today,tomorrow|pen,book|airport,station|city,street|walk,swim|eat,drink|read,write|breakfast,bread|egg,rice
cat,dog|lunch,dinner|dog,horse|cow,sheep|chicken,duck|tiger,lion|bear,tiger|grandma,grandpa|boyfriend,girlfriend|basketball,soccer|tennis,badminton|volleyball,basketball|subway,train|taxi,bus|boat,plane|summer,winter|spring,autumn|sea,river|lake,sea|mountain,forest|tree,grass|moon,star|sun,moon|eye,ear|nose,mouth|hand,leg|arm,leg|pencil,pen|newspaper,magazine|book,dictionary|sofa,chair|knife,spoon|bowl,plate|cup,bottle|beer,wine|cake,cookie|chocolate,candy|banana,orange|grape,orange|tomato,potato|jacket,coat|sweater,jacket|dress,pants|umbrella,raincoat|suitcase,bag|computer,camera|supermarket,market|library,bookstore|library,school|zoo,park|nurse,doctor|singer,painter|driver,pilot|king,prince|prince,princess|run,walk|jump,climb|laugh,cry|sing,dance|watch,clock|toothbrush,towel|birthday,wedding|city,village|snow,ice|piano,drum|theatre,museum
monkey,bear|rabbit,cat|bee,butterfly|motorcycle,car|watermelon,apple|fork,spoon|scarf,hat|pillow,towel|finger,hand|foot,hand|backpack,suitcase|candle,fire
pear,apple|peach,apple|wolf,dog|shark,fish|rainbow,cloud|scissors,knife
`,
  es: `
el té,el café|la leche,el zumo|el agua,la leche|el pan,el arroz|la manzana,la verdura|la carne,el pescado|la madre,el padre|el hermano,la hermana|el hijo,la hija|el marido,la mujer|el niño,la niña|el profesor,el estudiante|el profesor,el médico|el autobús,el tren|el coche,el autobús|el avión,el tren|la mesa,la silla|la cama,la silla|la puerta,la ventana|la casa,el hotel|el hotel,el hospital|la escuela,el hospital|la camisa,el abrigo|el zapato,la camisa|el sol,el calor|el frío,el calor|la cocina,el baño|la música,la película|hoy,mañana|la comida,el desayuno|el libro,el papel|el móvil,el ordenador|el móvil,la foto|el aeropuerto,la estación|la ciudad,la calle|la tienda,el restaurante|comer,beber|leer,escribir|hablar,escuchar|el huevo,el arroz|el hambre,la sed
el perro,el gato|el perro,el caballo|la abuela,la madre|el novio,la novia|el fútbol,el baloncesto|el metro,el tren|el taxi,el coche|el barco,el avión|el verano,el invierno|la primavera,el otoño|el mar,el río|la montaña,la tierra|el árbol,la planta|la luna,el sol|el ojo,la boca|la mano,el pie|la cabeza,la cara|la taza,el vaso|la botella,el vaso|la cerveza,el vino|la mochila,la bolsa|la bicicleta,el coche|el periódico,la revista|el periódico,el libro|la novela,el cuento|el cine,el teatro|la biblioteca,la librería|el supermercado,la tienda|el parque,el jardín|el regalo,la fiesta|el correo,la carta|la lluvia,el viento|cantar,bailar|correr,caminar|la ciudad,el pueblo|el escritor,el periodista|el fuego,la luz|el piso,la casa|la tarjeta,el dinero
el oso,el tigre|la oveja,el caballo|la gallina,el pájaro|el plátano,la naranja|la naranja,la manzana|el tomate,la verdura|el helado,el pastel|el chocolate,el helado|la cuchara,el cuchillo|el paraguas,el abrigo|el rey,el príncipe|el museo,la biblioteca|la oreja,el ojo|el brazo,la pierna|el dedo,la mano|el sofá,la silla|el lápiz,el bolígrafo|el cuaderno,el libro|la maleta,la mochila|el pintor,el cantante|la boda,el cumpleaños|el tenis,el fútbol|la estrella,la luna|la nube,la lluvia|el lago,el mar|el bosque,el jardín|la sal,el azúcar|nadar,correr
la playa,la isla|el mono,el oso|el conejo,el gato|el cerdo,la oveja|el pato,la gallina|el ratón,el gato|el lobo,el perro|la uva,la manzana|la sandía,la naranja|la galleta,el pastel|el plato,la taza|el reloj,el móvil|el rey,la princesa|la moto,la bicicleta
la abeja,la mariposa|el tiburón,la tortuga|el tenedor,la cuchara|el camión,el autobús|la almohada,la cama
`,
};
const split = (x: string) => x.trim().split(/[|\n]/).map((p) => p.split(',') as [string, string]);
export const PAIRS: Record<Course, [string, string][]> = { zh: split(LISTS.zh), en: split(LISTS.en), es: split(LISTS.es) };
