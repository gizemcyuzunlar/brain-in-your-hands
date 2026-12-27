// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: purple; icon-glyph: brain;
// The Daily Brain — günde bir bilimsel kavram.
// Bu dosya kaynaktır. iPhone'a kopyalanacak dosyayı `node daily-brain/build.mjs` üretir.

const CONFIG = {
  // Notion: "Bir Şeyler Anlatıcam" veri kaynağı. Bu bir şifre değildir; erişim anahtarı Keychain'de durur.
  dataSourceId: "bfdb5956-529e-44c2-b09f-e223d153195a",
  notionVersion: "2025-09-03",
  tokenKey: "daily-brain.notion-token",
  stateFile: "daily-brain-state.json",
}

const CONCEPTS = [
  {"id":"reward-prediction-error","field":"Neuroscience","name":"Reward Prediction Error","nameTr":"Ödül Tahmin Hatası","aliases":["Dopamin ödülde değil, beklentide."],"hook":"Dopamine tracks the surprise, not the prize.","en":"Midbrain dopamine neurons in monkeys fired at an unexpected reward. Once a cue reliably predicted that reward, the burst moved to the cue. When the promised reward never came, firing dipped. The signal reports the gap between what was expected and what arrived.","tr":"Maymunların orta beynindeki dopamin nöronları, beklenmedik bir ödüle güçlü yanıt verdi. Bir işaret ödülü güvenilir biçimde haber vermeye başlayınca yanıt ödülden işarete kaydı. Beklenen ödül gelmediğinde ateşleme düştü. Sinyal, ödülün kendisini değil, beklenen ile gerçekleşen arasındaki farkı bildiriyor.","application":"The same error signal is the core of temporal-difference learning, a family of algorithms that lets software learn from trial and error.","reel":"Hook: “Dopamin mutluluk hormonu değil.” Kargo takip ekranı ile kutuyu açma anını yan yana göster: beyin farkı ne zaman hesaplıyor?","caveat":"Temel kayıtlar maymunlardan. “Dopamin detoksu” gibi iddialar bu çalışmadan çıkmaz.","source":{"authors":"Schultz, Dayan & Montague","year":1997,"title":"A Neural Substrate of Prediction and Reward","journal":"Science","doi":"10.1126/science.275.5306.1593"}},
  {"id":"von-restorff-effect","field":"Cognitive Psychology","name":"Von Restorff Effect","nameTr":"Von Restorff Etkisi","aliases":["İzolasyon Etkisi","Isolation Effect"],"hook":"The odd one out is the one you remember.","en":"Put one number in a list of syllables and people recall it better than its neighbours. Hedwig von Restorff showed that an item gains a memory advantage when it is isolated from an otherwise uniform set. Distinctiveness depends on the background, not on the item alone.","tr":"Hecelerden oluşan bir listeye tek bir sayı koyduğunda, insanlar o sayıyı komşularından daha iyi hatırlar. Hedwig von Restorff, tekdüze bir kümenin içinde yalıtılan öğenin bellekte avantaj kazandığını gösterdi. Ayırt edicilik öğenin kendisinden değil, arka planla ilişkisinden doğar.","application":"Highlighting one line on a page can help it stick. Highlighting every line removes the contrast that made it work.","reel":"Hook: “Her şeyi vurgularsan hiçbir şeyi vurgulamamış olursun.” İzleyiciye 5 saniye bir liste göster, sonra hangisini hatırladığını sor.","source":{"authors":"von Restorff","year":1933,"title":"Über die Wirkung von Bereichsbildungen im Spurenfeld","journal":"Psychologische Forschung","doi":"10.1007/BF02409636"}},
  {"id":"loss-aversion","field":"Behavioral Economics","name":"Loss Aversion","nameTr":"Kayıptan Kaçınma","aliases":[],"hook":"Losing hurts more than winning pleases.","en":"Prospect theory describes how people actually choose under risk. They judge outcomes as gains or losses from a reference point rather than as final wealth, and the curve is steeper on the losing side. Losing a sum weighs more than winning the same sum.","tr":"Beklenti kuramı, insanların risk altında gerçekte nasıl seçim yaptığını anlatır. Sonuçları toplam servet olarak değil, bir referans noktasına göre kazanç ya da kayıp olarak değerlendiririz ve eğri kayıp tarafında daha diktir. Aynı miktarı kaybetmek, kazanmaktan daha ağır basar.","application":"“Don't lose your discount” and “get a discount” can describe the same offer, yet they set different reference points.","reel":"Hook: “100 lira bulmak mı, 100 lira kaybetmek mi daha çok akılda kalır?” Aynı teklifi iki cümleyle yaz ve izleyiciye hangisinin onu dürttüğünü sor.","caveat":"Kuram geniş çapta tekrarlandı; ancak kayıpların kaç kat ağır bastığı bağlama göre değişir.","source":{"authors":"Kahneman & Tversky","year":1979,"title":"Prospect Theory: An Analysis of Decision under Risk","journal":"Econometrica","doi":"10.2307/1914185"},"also":[{"label":"Ruggeri et al., 2020, Nature Human Behaviour","doi":"10.1038/s41562-020-0886-x"}]},
  {"id":"ikea-effect","field":"Consumer Behavior","name":"The IKEA Effect","nameTr":"IKEA Etkisi","aliases":[],"hook":"We overvalue what we built ourselves.","en":"People who assembled boxes, folded origami or built with bricks put a higher price on their own creations than others did, and saw their amateur work as close in value to expert work. The effect faded when they failed to finish. Labour leads to love only when it is completed.","tr":"Kutu monte eden, origami katlayan ya da tuğla parçalarla bir şey kuran insanlar, kendi yaptıklarına başkalarından daha yüksek değer biçti ve amatör işlerini uzman işine yakın gördü. İş yarım kaldığında etki zayıfladı. Emek ancak tamamlandığında sevgiye dönüşüyor.","application":"A product that asks for a small, finishable act of making can feel more valuable than one that arrives complete.","reel":"Hook: “Yamuk duran o rafı neden atamıyorsun?” Kendi yaptığın kusurlu bir şeyi göster, sonra başkasına kaç lira vereceğini sor.","source":{"authors":"Norton, Mochon & Ariely","year":2012,"title":"The IKEA Effect: When Labor Leads to Love","journal":"Journal of Consumer Psychology","doi":"10.1016/j.jcps.2011.08.002"}},
  {"id":"spotlight-effect","field":"Social Psychology","name":"The Spotlight Effect","nameTr":"Spot Işığı Etkisi","aliases":["Sahne Işığı Etkisi"],"hook":"Fewer people noticed than you think.","en":"Students walked into a room wearing an embarrassing T-shirt and guessed how many people had noticed it. They greatly overestimated. We are so anchored in our own experience that we adjust too little for the fact that others are busy with theirs.","tr":"Öğrenciler, utandıkları bir tişörtle bir odaya girip kaç kişinin fark ettiğini tahmin etti. Tahminleri gerçeğin epey üstündeydi. Kendi deneyimimize o kadar demirliyiz ki, başkalarının da kendi dünyasıyla meşgul olduğunu yeterince hesaba katmıyoruz.","application":"Before a talk or a first video, it helps to remember that small stumbles register far more strongly with you than with the audience.","reel":"Hook: “Dün dilin sürçtü ya, kimse hatırlamıyor.” Videoda bilerek küçük bir tuhaflık sakla, sonda kaç kişinin fark ettiğini sor.","source":{"authors":"Gilovich, Medvec & Savitsky","year":2000,"title":"The Spotlight Effect in Social Judgment","journal":"Journal of Personality and Social Psychology","doi":"10.1037/0022-3514.78.2.211"}},
  {"id":"subtraction-neglect","field":"Creativity Research","name":"Subtraction Neglect","nameTr":"Çıkarmayı Gözden Kaçırma","aliases":["Subtractive Changes"],"hook":"Asked to improve, we add. We forget to remove.","en":"Across a series of experiments, people asked to improve objects, ideas or situations searched for things to add and overlooked solutions that take something away. They found subtractive answers more often when reminded of them, or when they had more chances to think.","tr":"Bir dizi deneyde nesneleri, fikirleri ya da durumları iyileştirmesi istenen insanlar ekleyecek bir şey aradı ve bir şeyi çıkararak bulunacak çözümleri gözden kaçırdı. Çıkarmanın mümkün olduğu hatırlatıldığında ya da düşünmek için daha çok fırsat verildiğinde bu çözümleri daha sık buldular.","application":"Add one question to every edit or design review: what would this look like with one part missing?","reel":"Hook: “Bu videoyu iyileştirmek için ne eklerdin? Yanlış soru.” Aynı sahneyi her seferinde bir öğe çıkararak üç kez göster.","source":{"authors":"Adams, Converse, Hales & Klotz","year":2021,"title":"People systematically overlook subtractive changes","journal":"Nature","doi":"10.1038/s41586-021-03380-y"}},
  {"id":"place-cells","field":"Neuroscience","name":"Place Cells","nameTr":"Yer Hücreleri","aliases":["Mekân Hücreleri"],"hook":"Some neurons fire only where you are.","en":"Recording from the hippocampus of freely moving rats, O'Keefe and Dostrovsky found units that became active when the animal was in a particular part of its environment. They proposed that the hippocampus gives the brain a spatial map.","tr":"O'Keefe ve Dostrovsky, serbestçe dolaşan sıçanların hipokampusundan kayıt alırken, yalnızca hayvan ortamın belirli bir bölgesindeyken etkinleşen birimler buldu. Hipokampusun beyne bir mekân haritası sunduğunu öne sürdüler.","application":"The method of loci, placing ideas along an imagined route, leans on how readily we remember places.","reel":"Hook: “Beyninde ‘buradasın’ diyen hücreler var.” Evinin planını çiz, her odada başka bir nöronu yak.","caveat":"İlk bulgu küçük bir sıçan çalışmasıydı. John O'Keefe bu çizgideki işiyle 2014 Nobel Ödülü'nü paylaştı.","source":{"authors":"O'Keefe & Dostrovsky","year":1971,"title":"The hippocampus as a spatial map. Preliminary evidence from unit activity in the freely-moving rat","journal":"Brain Research","doi":"10.1016/0006-8993(71)90358-1"}},
  {"id":"testing-effect","field":"Cognitive Psychology","name":"The Testing Effect","nameTr":"Test Etkisi","aliases":["Retrieval Practice","Geri Çağırma Pratiği"],"hook":"Recalling beats rereading. Just not at first.","en":"Students read a passage, then either studied it again or tried to recall it. Five minutes later the rereaders did better. Two days and one week later, those who had practised recall remembered more. Retrieving a memory does more than measure it. It strengthens it.","tr":"Öğrenciler bir metni okuduktan sonra ya yeniden çalıştı ya da hatırlamaya çalıştı. Beş dakika sonra yeniden okuyanlar daha iyiydi. İki gün ve bir hafta sonra ise hatırlama pratiği yapanlar daha çok şey biliyordu. Bir anıyı geri çağırmak onu yalnızca ölçmez, güçlendirir.","application":"Close the book and write down what you remember. The effort that feels unproductive is the useful part.","reel":"Hook: “Altını çizmek çalışmak değildir.” Videonun başında üç kelime ver, sonda geri iste: izleyici etkiyi kendi yaşasın.","source":{"authors":"Roediger & Karpicke","year":2006,"title":"Test-Enhanced Learning: Taking Memory Tests Improves Long-Term Retention","journal":"Psychological Science","doi":"10.1111/j.1467-9280.2006.01693.x"}},
  {"id":"anchoring","field":"Behavioral Economics","name":"Anchoring","nameTr":"Çıpalama Etkisi","aliases":["Çapalama Etkisi","Anchoring Effect"],"hook":"The first number quietly sets the range.","en":"A wheel of fortune stopped on a number, and people then estimated an unrelated percentage. Those who saw a high number guessed higher than those who saw a low one. We start from whatever value is at hand and adjust too little.","tr":"Bir çarkıfelek bir sayıda durdu, ardından insanlar bununla ilgisiz bir yüzdeyi tahmin etti. Yüksek sayı görenler, düşük sayı görenlerden daha yüksek tahminde bulundu. Elimizin altındaki ilk değerden başlıyor ve ondan yeterince uzaklaşamıyoruz.","application":"A crossed-out original price works as an anchor. So does the first figure named in a salary talk.","reel":"Hook: “Bu kahve 400 lira. Şaka, 180.” 180'in artık neden ucuz geldiğini tek nefeste anlat.","source":{"authors":"Tversky & Kahneman","year":1974,"title":"Judgment under Uncertainty: Heuristics and Biases","journal":"Science","doi":"10.1126/science.185.4157.1124"}},
  {"id":"choice-overload","field":"Consumer Behavior","name":"Choice Overload","nameTr":"Seçim Paradoksu","aliases":["Seçim Fazlalığı","Paradox of Choice"],"hook":"More options can mean fewer decisions.","en":"A shop offered tastings of either 24 or 6 jams. The larger display drew more visitors, but shoppers who saw the smaller one were far more likely to buy. An abundance of options can attract us and still make it harder to choose.","tr":"Bir markette müşterilere ya 24 ya da 6 çeşit reçel tattırıldı. Büyük tezgâh daha çok ilgi çekti, ama küçük tezgâhı görenlerin satın alma olasılığı çok daha yüksekti. Seçenek bolluğu bizi çekebilir, aynı anda karar vermeyi zorlaştırabilir.","application":"Grouping, defaults and a short recommended list can help more than simply cutting the catalogue.","reel":"Hook: “40 dakika film seçip hiçbirini izlemedin.” Ünlü reçel deneyini anlat, sonra ters köşe: etki her zaman çıkmıyor. Peki ne zaman?","caveat":"Tartışmalı bir etki. 50 deneyi kapsayan bir meta-analiz, ortalama etkiyi neredeyse sıfır buldu; koşullar belirleyici.","source":{"authors":"Iyengar & Lepper","year":2000,"title":"When choice is demotivating: Can one desire too much of a good thing?","journal":"Journal of Personality and Social Psychology","doi":"10.1037/0022-3514.79.6.995"},"also":[{"label":"Scheibehenne, Greifeneder & Todd, 2010, Journal of Consumer Research","doi":"10.1086/651235"}]},
  {"id":"bystander-effect","field":"Social Psychology","name":"The Bystander Effect","nameTr":"Seyirci Etkisi","aliases":["Diffusion of Responsibility"],"hook":"When everyone is watching, no one feels called.","en":"Participants heard someone apparently having a seizure over an intercom. Those who believed they were the only listener were more likely to help, and faster, than those who thought others were listening too. Responsibility thins out as it is shared.","tr":"Katılımcılar, interkomdan nöbet geçiriyor gibi görünen birini duydu. Tek dinleyici olduğunu sananlar, başkalarının da dinlediğini düşünenlere göre hem daha sık hem daha hızlı yardım etti. Sorumluluk, paylaşıldıkça inceliyor.","application":"In an emergency, address one person directly: “You, in the blue coat, call an ambulance.”","reel":"Hook: “Yardım edin! diye bağırma. Bunu söyle.” Kalabalıkta tek kişiyi seçerek seslenmenin farkını canlandır.","caveat":"Laboratuvar bulgusu “kimse yardım etmez” demek değil: güvenlik kameralarıyla incelenen gerçek olayların çoğunda en az bir kişi müdahale etti.","source":{"authors":"Darley & Latané","year":1968,"title":"Bystander intervention in emergencies: Diffusion of responsibility","journal":"Journal of Personality and Social Psychology","doi":"10.1037/h0025589"},"also":[{"label":"Philpot et al., 2020, American Psychologist","doi":"10.1037/amp0000469"}]},
  {"id":"functional-fixedness","field":"Creativity Research","name":"Functional Fixedness","nameTr":"İşlevsel Takılma","aliases":["İşlevsel Sabitlik"],"hook":"Knowing what it is for hides what it could be.","en":"Duncker asked people to fix a candle to a door using a few objects, including small boxes. When the boxes arrived filled with material, fewer people thought of using them as a shelf. An object's familiar function can block us from seeing its other uses.","tr":"Duncker, insanlardan birkaç nesneyle, aralarında küçük kutular da vardı, bir mumu kapıya sabitlemelerini istedi. Kutular içleri dolu verildiğinde, onları raf olarak kullanmayı daha az kişi akıl etti. Bir nesnenin bildik işlevi, diğer kullanımlarını görmemizi engelleyebilir.","application":"Describe the parts of a problem by material and shape rather than by name: not “a box” but “a flat, stiff surface with edges”.","reel":"Hook: “Mum, kibrit, bir kutu raptiye. Mumu duvara nasıl tutturursun?” Cevaptan önce 5 saniye sessizlik bırak.","source":{"authors":"Duncker","year":1945,"title":"On problem-solving","journal":"Psychological Monographs","doi":"10.1037/h0093599"}},
  {"id":"taxi-driver-hippocampus","field":"Neuroscience","name":"Experience-Dependent Plasticity","nameTr":"Deneyime Bağlı Beyin Plastisitesi","aliases":["Taksici Hipokampusu","London Taxi Drivers"],"hook":"Learning a city can leave a mark on the brain.","en":"Brain scans showed that licensed London taxi drivers had a larger posterior hippocampus than control subjects, and its volume correlated with the time they had spent driving. The adult brain appears able to change its structure in response to demand.","tr":"Beyin taramaları, lisanslı Londra taksicilerinin arka hipokampusunun kontrol grubundan daha büyük olduğunu ve hacmin taksicilikte geçen süreyle ilişkili olduğunu gösterdi. Yetişkin beyni, ihtiyaca yanıt olarak yapısını değiştirebiliyor gibi görünüyor.","application":"Try reaching a familiar place without turn-by-turn directions and let yourself build the map.","reel":"Hook: “Londra'da taksici olmak için bir şehri ezberlemen gerekiyor.” Haritadaki sokakları nöron dallarına dönüştür.","caveat":"Bu çalışma kesitsel, yani tek başına nedensellik göstermez. Aynı ekibin 2011'deki izleme çalışması eğitimle gelen değişimi destekledi.","source":{"authors":"Maguire et al.","year":2000,"title":"Navigation-related structural change in the hippocampi of taxi drivers","journal":"PNAS","doi":"10.1073/pnas.070039597"},"also":[{"label":"Woollett & Maguire, 2011, Current Biology","doi":"10.1016/j.cub.2011.11.018"}]},
  {"id":"inattentional-blindness","field":"Cognitive Psychology","name":"Inattentional Blindness","nameTr":"Dikkatsizlik Körlüğü","aliases":["Görünmez Goril","Invisible Gorilla"],"hook":"Looking at something is not seeing it.","en":"Viewers counted basketball passes in a short film while a person in a gorilla suit walked through the scene. About half did not notice. When attention is committed to a demanding task, even a striking event in plain view can go unseen.","tr":"İzleyiciler kısa bir filmde basketbol paslarını sayarken, goril kostümlü biri sahnenin içinden yürüyüp geçti. Yaklaşık yarısı fark etmedi. Dikkat zorlu bir göreve bağlandığında, göz önündeki çarpıcı bir olay bile görülmeyebilir.","application":"Hands-free does not mean attention-free. A driver deep in a call can look at a hazard and miss it.","reel":"Hook: “Ekrandaki kırmızı noktaları say.” Arkada bariz bir şeyi değiştir, sonda sor: onu gördün mü?","source":{"authors":"Simons & Chabris","year":1999,"title":"Gorillas in Our Midst: Sustained Inattentional Blindness for Dynamic Events","journal":"Perception","doi":"10.1068/p281059"}},
  {"id":"default-effect","field":"Behavioral Economics","name":"The Default Effect","nameTr":"Varsayılan Seçenek Etkisi","aliases":["Dürtme Teorisi","Nudge","Nudge Theory"],"hook":"The box already ticked often wins.","en":"In an online experiment, far more people agreed to be organ donors when donation was the default and they had to opt out than when they had to opt in. European countries showed a similar divide in consent rates. Doing nothing is also a choice, and someone designed it.","tr":"Çevrim içi bir deneyde, organ bağışı varsayılan olduğunda ve insanların vazgeçmek için işlem yapması gerektiğinde, bağışı kabul edenlerin oranı çok daha yüksekti. Avrupa ülkelerinin onay oranlarında da benzer bir uçurum vardı. Hiçbir şey yapmamak da bir seçimdir ve onu birisi tasarlamıştır.","application":"Make the option you will be glad about tomorrow the one that happens by itself, such as an automatic transfer to savings.","reel":"Hook: “Bugün verdiğin en büyük kararı sen vermedin.” Telefonundaki varsayılan ayarları tek tek göster.","caveat":"Yüksek onay oranı, gerçekleşen bağış sayısının aynı ölçüde artması anlamına gelmez.","source":{"authors":"Johnson & Goldstein","year":2003,"title":"Do Defaults Save Lives?","journal":"Science","doi":"10.1126/science.1091721"}},
  {"id":"decoy-effect","field":"Consumer Behavior","name":"The Decoy Effect","nameTr":"Yem Etkisi","aliases":["Tuzak Etkisi","Attraction Effect","Asymmetric Dominance"],"hook":"An option nobody picks can change what you pick.","en":"Add a third option that is clearly worse than one of the original two, but not the other, and more people choose the one that beats it. In theory a new alternative should not raise the share of an existing one. In these experiments it did.","tr":"İki seçeneğe, bunlardan yalnızca birine göre açıkça daha kötü olan bir üçüncüsünü ekle: daha çok insan onu yenen seçeneğe yönelir. Kurama göre yeni bir alternatif, mevcut birinin payını artırmamalı. Bu deneylerde artırdı.","application":"When a price list has a strange middle tier, compare the other two as if it were not there.","reel":"Hook: “Orta boy patlamış mısır satılmak için orada değil.” Üç bardakla fiyatı göster, ortadakini kaldır, seçim değişiyor mu diye sor.","source":{"authors":"Huber, Payne & Puto","year":1982,"title":"Adding Asymmetrically Dominated Alternatives: Violations of Regularity and the Similarity Hypothesis","journal":"Journal of Consumer Research","doi":"10.1086/208899"}},
  {"id":"mere-exposure","field":"Social Psychology","name":"The Mere Exposure Effect","nameTr":"Salt Maruz Kalma Etkisi","aliases":["Maruz Kalma Etkisi"],"hook":"Familiar begins to feel like good.","en":"Zajonc showed people nonsense words, unfamiliar characters and photographs of faces at different frequencies. The more often something had appeared, the more favourably it was rated. Repetition alone, without reward or argument, was enough to shift preference.","tr":"Zajonc insanlara anlamsız kelimeleri, tanımadıkları yazı karakterlerini ve yüz fotoğraflarını farklı sıklıklarda gösterdi. Bir şey ne kadar sık göründüyse o kadar olumlu değerlendirildi. Ödül ya da ikna olmadan, tekrar tek başına tercihi kaydırmaya yetti.","application":"A new logo or song often meets resistance at first. Early dislike may partly be unfamiliarity.","reel":"Hook: “Bu şarkıyı ilk duyduğunda sevmemiştin.” Videoda küçük bir şekli beş kez geçir, sonda hangisini beğendiğini sor.","source":{"authors":"Zajonc","year":1968,"title":"Attitudinal effects of mere exposure","journal":"Journal of Personality and Social Psychology","doi":"10.1037/h0025848"}},
  {"id":"walking-and-creativity","field":"Creativity Research","name":"Walking and Creative Thinking","nameTr":"Yürümek ve Fikir Üretmek","aliases":["Yürüyüş ve Yaratıcılık","Walking and Creativity"],"hook":"Ideas come more easily on foot.","en":"In four experiments, most people produced more novel uses for everyday objects while walking than while sitting, even on a treadmill facing a blank wall. The lift carried over briefly after they sat down. Walking helped generate ideas. It did not help in finding the single correct answer.","tr":"Dört deneyde çoğu insan, gündelik nesneler için yürürken otururken olduğundan daha çok özgün kullanım buldu; boş bir duvara bakan koşu bandında bile. Etki oturduktan sonra kısa süre devam etti. Yürümek fikir üretmeye yaradı, tek doğru cevabı bulmaya ise yaramadı.","application":"Walk to collect options, then sit down to choose between them.","reel":"Hook: “Masada takıldıysan masadan kalk.” Videoyu yürürken çek, son cümlede otur: şimdi seçme zamanı.","source":{"authors":"Oppezzo & Schwartz","year":2014,"title":"Give your ideas some legs: The positive effect of walking on creative thinking","journal":"Journal of Experimental Psychology: Learning, Memory, and Cognition","doi":"10.1037/a0036577"}},
  {"id":"memory-reconsolidation","field":"Neuroscience","name":"Memory Reconsolidation","nameTr":"Belleğin Yeniden Pekişmesi","aliases":["Yeniden Konsolidasyon"],"hook":"A recalled memory is briefly open to change.","en":"Rats learned to fear a tone. When the memory was reactivated and protein synthesis in the amygdala was then blocked, the fear response was later impaired. Without reactivation, the drug had no such effect. Recall seemed to make a settled memory unstable until it was stored again.","tr":"Sıçanlar bir sesten korkmayı öğrendi. Anı yeniden etkinleştirilip ardından amigdalada protein sentezi durdurulduğunda, korku tepkisi sonradan zayıfladı. Anı etkinleştirilmediğinde ilaç bu etkiyi yapmadı. Hatırlamak, yerleşmiş bir anıyı yeniden depolanana kadar kararsız hale getiriyor gibi görünüyor.","application":"The finding opened research into whether distressing memories could be softened during recall. That work is still experimental.","reel":"Hook: “Bir anıyı hatırlamak, dosyayı açıp yeniden kaydetmek gibi.” Aynı fotoğrafı her açılışta biraz değiştir.","caveat":"Hayvan çalışması. İnsanlarda sonuçlar karışık; tedavi iddiası olarak sunma.","source":{"authors":"Nader, Schafe & LeDoux","year":2000,"title":"Fear memories require protein synthesis in the amygdala for reconsolidation after retrieval","journal":"Nature","doi":"10.1038/35021052"}},
  {"id":"mcgurk-effect","field":"Cognitive Psychology","name":"The McGurk Effect","nameTr":"McGurk Etkisi","aliases":[],"hook":"Your eyes can change what you hear.","en":"Play the sound “ba” over a video of a mouth saying “ga”, and many people hear “da”. Close your eyes and the “ba” returns. Speech perception blends what we hear with the lips we see, and the blend happens without asking us.","tr":"“Ga” diyen bir ağız videosunun üzerine “ba” sesini koy: pek çok kişi “da” duyar. Gözlerini kapatınca “ba” geri gelir. Konuşmayı algılarken duyduğumuzu, gördüğümüz dudaklarla harmanlıyoruz ve bu bize sorulmadan oluyor.","application":"In a noisy room or on a poor call, seeing the speaker's face can make the words clearer.","reel":"Hook: “Kulağına güvenme. Gözünü kapat, tekrar dinle.” Etkiyi kendi yüzünle çek; bu video sesli izlenmek zorunda.","caveat":"Herkes yanılsamayı aynı güçte yaşamaz.","source":{"authors":"McGurk & MacDonald","year":1976,"title":"Hearing lips and seeing voices","journal":"Nature","doi":"10.1038/264746a0"}},
  {"id":"endowment-effect","field":"Behavioral Economics","name":"The Endowment Effect","nameTr":"Sahiplik Etkisi","aliases":["Mülkiyet Etkisi","Endowment Effect"],"hook":"Owning it makes it worth more.","en":"Half the participants were given a mug, then everyone could trade. Owners typically asked for about twice what buyers were willing to pay, so far fewer mugs changed hands than standard theory predicts. A few minutes of ownership were enough to raise the price.","tr":"Katılımcıların yarısına birer kupa verildi, sonra herkes takas yapabildi. Sahipler genellikle alıcıların ödemeye razı olduğunun yaklaşık iki katını istedi; bu yüzden standart kuramın öngördüğünden çok daha az kupa el değiştirdi. Birkaç dakikalık sahiplik fiyatı yükseltmeye yetti.","application":"When clearing a wardrobe, ask what you would pay for the item today if you did not already own it.","reel":"Hook: “Bu kupayı 50 liraya alır mısın? Peki senin olsaydı kaça satardın?” İki cevabı yan yana koy.","source":{"authors":"Kahneman, Knetsch & Thaler","year":1990,"title":"Experimental Tests of the Endowment Effect and the Coase Theorem","journal":"Journal of Political Economy","doi":"10.1086/261737"}},
  {"id":"price-placebo","field":"Consumer Behavior","name":"Marketing Placebo Effect","nameTr":"Pazarlama Plasebosu","aliases":["Fiyat Plasebosu","Price Placebo"],"hook":"The same wine tasted better at a higher price.","en":"People tasted wines in a scanner while being told their prices. Unknown to them, some wines were served twice, at two different prices. At the higher price they reported more pleasure, and activity rose in the medial orbitofrontal cortex, a region linked to experienced pleasantness.","tr":"İnsanlar tarayıcının içinde, fiyatları söylenen şarapları tattı. Bilmedikleri şey, bazı şarapların iki farklı fiyatla iki kez sunulmasıydı. Yüksek fiyatta daha çok keyif aldıklarını söylediler ve deneyimlenen hoşlukla ilişkilendirilen medial orbitofrontal kortekste etkinlik arttı.","application":"Taste blind before deciding that the expensive one is better.","reel":"Hook: “İki kahve, tek demlik, iki fiyat.” Arkadaşlarına kör tadım yaptır, tepkilerini kaydet, sonra gerçeği açıkla.","caveat":"20 kişilik küçük bir fMRI çalışması; bölge etkinliği tek başına “beyin kandırıldı” demek değildir.","source":{"authors":"Plassmann, O'Doherty, Shiv & Rangel","year":2008,"title":"Marketing actions can modulate neural representations of experienced pleasantness","journal":"PNAS","doi":"10.1073/pnas.0706929105"}},
  {"id":"false-consensus","field":"Social Psychology","name":"False Consensus Effect","nameTr":"Yanlış Uzlaşma Etkisi","aliases":["Sahte Uzlaşı Etkisi","False Consensus"],"hook":"Surely everyone else would do the same.","en":"Students were asked to walk around campus wearing a sandwich board. Those who agreed thought most others would agree. Those who refused thought most would refuse. We treat our own choices as common and read different ones as revealing something odd.","tr":"Öğrencilerden, üzerlerinde bir reklam panosuyla kampüste dolaşmaları istendi. Kabul edenler çoğu kişinin kabul edeceğini, reddedenler ise çoğu kişinin reddedeceğini düşündü. Kendi seçimlerimizi yaygın sayıyor, farklı olanları kişinin tuhaflığına yoruyoruz.","application":"“I would never click that” is not user research. Ask someone who is not you.","reel":"Hook: “Bence herkes böyle düşünüyor.” Hikâyede ikiye bölen bir anket aç, önce izleyiciye sonucu tahmin ettir.","source":{"authors":"Ross, Greene & House","year":1977,"title":"The “false consensus effect”: An egocentric bias in social perception and attribution processes","journal":"Journal of Experimental Social Psychology","doi":"10.1016/0022-1031(77)90049-X"}},
  {"id":"einstellung-effect","field":"Creativity Research","name":"The Einstellung Effect","nameTr":"Einstellung Etkisi","aliases":["Zihinsel Kurulum Etkisi","Mental Set"],"hook":"A method that worked hides a better one.","en":"Luchins gave people water-jar puzzles that all yielded to one long formula. When later puzzles had a much shorter solution, many kept using the long one. People who had not learned the formula saw the shortcut readily. Success can narrow the search.","tr":"Luchins, insanlara hepsi aynı uzun formülle çözülen su kabı bulmacaları verdi. Sonraki bulmacaların çok daha kısa bir çözümü olduğunda bile pek çok kişi uzun yolu kullanmayı sürdürdü. Formülü öğrenmemiş olanlar kısa yolu kolayca gördü. Başarı, arayışı daraltabilir.","application":"Show a problem to someone new before explaining how you usually solve it.","reel":"Hook: “Tecrübe bazen seni daha yavaş yapar.” Üç kapla su bulmacasını çöz, dördüncüde kısa yolu kaç kişinin gördüğünü sor.","source":{"authors":"Luchins","year":1942,"title":"Mechanization in problem solving: The effect of Einstellung","journal":"Psychological Monographs","doi":"10.1037/h0093502"}},
  {"id":"rubber-hand-illusion","field":"Neuroscience","name":"The Rubber Hand Illusion","nameTr":"Lastik El Yanılsaması","aliases":["Lastik El İllüzyonu"],"hook":"Your sense of body can be borrowed.","en":"A rubber hand lies in view while your own is hidden. Both are stroked with a brush in time. Many people begin to feel the touch on the rubber hand, as if it were theirs. The feeling of owning a body is built from matching sight, touch and position.","tr":"Kendi elin gizliyken önünde lastik bir el durur. İkisi de fırçayla aynı anda okşanır. Pek çok insan dokunuşu lastik elde, sanki kendi eliymiş gibi hissetmeye başlar. Bedene sahip olma duygusu; görme, dokunma ve konum bilgisinin eşleşmesinden kuruluyor.","application":"The principle informs work on prosthetic limbs and virtual reality, where matched feedback helps a new body feel like one's own.","reel":"Hook: “Bu el benim değil ama acıyor.” Mutfak eldiveni, iki fırça ve bir kartonla deneyi evde kur.","source":{"authors":"Botvinick & Cohen","year":1998,"title":"Rubber hands ‘feel’ touch that eyes see","journal":"Nature","doi":"10.1038/35784"}},
  {"id":"serial-position-effect","field":"Cognitive Psychology","name":"Serial Position Effect","nameTr":"Sıra Etkisi","aliases":["Öncelik ve Sonralık Etkisi","Primacy and Recency"],"hook":"Beginnings and endings survive. Middles fade.","en":"People heard lists of words and recalled them in any order. The last few words came back best, the first few next, and those in the middle worst. Plotted by position, memory draws the same lopsided curve for lists of different lengths.","tr":"İnsanlar kelime listeleri dinledi ve hatırladıklarını istedikleri sırayla söyledi. En iyi son birkaç kelime, ardından ilk birkaç kelime hatırlandı; ortadakiler en zayıftı. Sıraya göre çizildiğinde bellek, farklı uzunluktaki listelerde aynı çarpık eğriyi veriyor.","application":"In a talk, place the point that matters first or last and let the middle carry the detail.","reel":"Hook: “Bu videonun ortasını unutacaksın.” Dokuz kelime say, sonra yorumlara hatırladıklarını yazmalarını iste.","source":{"authors":"Murdock","year":1962,"title":"The serial position effect of free recall","journal":"Journal of Experimental Psychology","doi":"10.1037/h0045106"}},
  {"id":"present-bias","field":"Behavioral Economics","name":"Present Bias","nameTr":"Şimdiki Zaman Yanlılığı","aliases":["Zaman Miyobu","Hyperbolic Discounting"],"hook":"Tomorrow's self keeps breaking today's promise.","en":"Laibson modelled people who give extra weight to right now over every later moment. Plans that look sensible from a distance reverse when the time comes. Such people can gain from commitments that tie their own hands, such as savings that are hard to withdraw.","tr":"Laibson, “şu an”a sonraki bütün anlardan fazladan ağırlık veren insanları modelledi. Uzaktan mantıklı görünen planlar, vakti gelince tersine dönüyor. Böyle insanlar, çekilmesi zor birikimler gibi kendi elini bağlayan taahhütlerden kazançlı çıkabilir.","application":"Decide in advance and add friction to the exit: book the class, tell a friend, move the money on payday.","reel":"Hook: “Pazartesi başlayacak olan kişi sen değilsin.” Bugünkü sen ile yarınki seni iki ayrı karakter olarak oyna.","caveat":"Bu makale matematiksel bir ekonomi modeli; tek bir davranış deneyi değil.","source":{"authors":"Laibson","year":1997,"title":"Golden Eggs and Hyperbolic Discounting","journal":"The Quarterly Journal of Economics","doi":"10.1162/003355397555253"}},
  {"id":"goal-gradient","field":"Consumer Behavior","name":"The Goal-Gradient Effect","nameTr":"Hedefe Yaklaşma Etkisi","aliases":["Goal Gradient","Hedef Gradyanı"],"hook":"The closer the finish, the faster we go.","en":"Members of a café reward programme bought coffee more often as they neared the free cup. A twelve-stamp card with two stamps already filled was completed faster than a plain ten-stamp card, though both needed ten purchases. The sense of progress did the work.","tr":"Bir kafenin sadakat programına katılanlar, bedava kahveye yaklaştıkça daha sık kahve aldı. İki damgası hazır basılmış on iki damgalık kart, boş on damgalık karttan daha hızlı tamamlandı; oysa ikisi de on alışveriş istiyordu. İşi yapan, ilerleme hissiydi.","application":"Start a to-do list with something already done. It is a small push with the same mechanism.","reel":"Hook: “Bu kartın iki damgası bedava. Neden?” İki kahve kartını yan yana koy, hangisini önce bitireceğini sor.","source":{"authors":"Kivetz, Urminsky & Zheng","year":2006,"title":"The Goal-Gradient Hypothesis Resurrected: Purchase Acceleration, Illusionary Goal Progress, and Customer Retention","journal":"Journal of Marketing Research","doi":"10.1509/jmkr.43.1.39"}},
  {"id":"pluralistic-ignorance","field":"Social Psychology","name":"Pluralistic Ignorance","nameTr":"Çoğulcu Cehalet","aliases":["Çoğunluk Yanılgısı"],"hook":"Everyone doubts it. Everyone thinks they are alone.","en":"Princeton students were privately less comfortable with campus drinking than they believed their peers to be. Each person took the others' behaviour as sincere and their own doubt as unusual. A norm can stand even when few people privately support it.","tr":"Princeton öğrencileri, kampüsteki alkol kültüründen içten içe rahatsızdı, ama arkadaşlarının daha rahat olduğunu sanıyordu. Herkes başkalarının davranışını samimi, kendi kuşkusunu ise istisna saydı. Bir norm, onu içten destekleyen az kişi olsa bile ayakta kalabilir.","application":"When a meeting falls silent after “any questions?”, ask everyone to write one down instead.","reel":"Hook: “Kimse anlamadı ama herkes başını salladı.” Toplantı sahnesini oyna; iç sesleri altyazıyla göster.","source":{"authors":"Prentice & Miller","year":1993,"title":"Pluralistic ignorance and alcohol use on campus: Some consequences of misperceiving the social norm","journal":"Journal of Personality and Social Psychology","doi":"10.1037/0022-3514.64.2.243"}},
  {"id":"production-blocking","field":"Creativity Research","name":"Production Blocking","nameTr":"Üretim Tıkanması","aliases":["Beyin Fırtınası Yanılgısı","Brainstorming"],"hook":"Brainstorming together can yield fewer ideas.","en":"Interacting groups produced fewer ideas than the same number of people working alone and pooling results. Diehl and Stroebe tested several explanations, and one stood out: only one person can speak at a time. Waiting for a turn gets in the way of thinking.","tr":"Birlikte beyin fırtınası yapan gruplar, aynı sayıda kişinin tek başına çalışıp fikirlerini birleştirmesine göre daha az fikir üretti. Diehl ve Stroebe birkaç açıklamayı sınadı ve biri öne çıktı: aynı anda yalnızca bir kişi konuşabiliyor. Sıra beklemek düşünmenin önüne geçiyor.","application":"Let everyone write alone for ten minutes first, then share. Use the group to build and choose.","reel":"Hook: “Beyin fırtınası toplantısını iptal et.” Aynı ekiple iki tur dene: önce konuşarak, sonra sessizce yazarak. Fikirleri say.","source":{"authors":"Diehl & Stroebe","year":1987,"title":"Productivity loss in brainstorming groups: Toward the solution of a riddle","journal":"Journal of Personality and Social Psychology","doi":"10.1037/0022-3514.53.3.497"}},
  {"id":"default-mode-network","field":"Neuroscience","name":"The Brain's Default Mode","nameTr":"Beynin Varsayılan Modu","aliases":["Default Mode Network","Varsayılan Mod Ağı","DMN"],"hook":"At rest, the brain is not idle.","en":"Raichle and colleagues noticed that certain regions consistently lowered their activity when people turned to a demanding task. They proposed an organised baseline, a default mode that is active at rest and suspended when attention turns to the outside world.","tr":"Raichle ve ekibi, insanlar zorlu bir göreve yöneldiğinde belirli bölgelerin etkinliğinin tutarlı biçimde azaldığını fark etti. Dinlenirken etkin olan, dikkat dış dünyaya döndüğünde askıya alınan düzenli bir temel durum, bir “varsayılan mod” önerdiler.","application":"Leave a few gaps in the day without a screen. Rest is an active state of the brain, not an absence.","reel":"Hook: “Hiçbir şey yapmadığında beynin ne yapıyor?” 5 saniye boş ekran göster, sonra sor: az önce ne düşündün?","caveat":"Çalışma, varsayılan modun yaratıcılığı artırdığını göstermedi. O bağlantı sonraki, ayrı bir araştırma konusu.","source":{"authors":"Raichle et al.","year":2001,"title":"A default mode of brain function","journal":"PNAS","doi":"10.1073/pnas.98.2.676"}},
  {"id":"misinformation-effect","field":"Cognitive Psychology","name":"The Misinformation Effect","nameTr":"Yanlış Bilgi Etkisi","aliases":["Misinformation Effect","Yönlendirici Soru Etkisi"],"hook":"One word in the question can bend the memory.","en":"After watching films of car accidents, people estimated the speed. Asked how fast the cars were going when they “smashed”, they gave higher numbers than when the cars “contacted”. A week later, those who heard “smashed” were more likely to report broken glass. There was none.","tr":"Araba kazası filmleri izleyen insanlar hızı tahmin etti. Arabalar birbirine “bindirdiğinde” diye sorulanlar, “temas ettiğinde” diye sorulanlardan daha yüksek hız söyledi. Bir hafta sonra “bindirdi” sözünü duyanlar, kırık cam gördüğünü daha sık bildirdi. Filmde kırık cam yoktu.","application":"Ask open questions when you want an honest account: “What happened?” rather than “How bad was it?”","reel":"Hook: “Kırık camı gördün mü? Cam yoktu.” Aynı klibi iki farklı fiille sor, yorumlardaki tahminleri karşılaştır.","source":{"authors":"Loftus & Palmer","year":1974,"title":"Reconstruction of automobile destruction: An example of the interaction between language and memory","journal":"Journal of Verbal Learning and Verbal Behavior","doi":"10.1016/S0022-5371(74)80011-3"}},
  {"id":"peak-end-rule","field":"Behavioral Economics","name":"The Peak-End Rule","nameTr":"Zirve-Son Kuralı","aliases":["Peak End Rule","Doruk-Son Kuralı"],"hook":"Memory keeps the peak and the ending.","en":"People held a hand in painfully cold water for 60 seconds. In another trial they did the same, then kept it in 30 seconds longer while the water warmed slightly. Most chose to repeat the longer one. A better ending outweighed more total pain.","tr":"İnsanlar ellerini 60 saniye acı verecek kadar soğuk suda tuttu. Başka bir denemede aynısını yapıp, su biraz ısınırken 30 saniye daha beklediler. Çoğu, uzun olanı tekrarlamayı seçti. Daha iyi bir son, toplamda daha fazla acıya ağır bastı.","application":"Plan the last ten minutes of a workshop, a visit or a trip with as much care as the opening.","reel":"Hook: “Tatilin son günü, bütün tatili değiştirir.” Aynı günü iki farklı finalle kurgula, hangisini hatırlayacağını sor.","source":{"authors":"Kahneman, Fredrickson, Schreiber & Redelmeier","year":1993,"title":"When More Pain Is Preferred to Less: Adding a Better End","journal":"Psychological Science","doi":"10.1111/j.1467-9280.1993.tb00589.x"}},
  {"id":"credit-card-premium","field":"Consumer Behavior","name":"The Credit Card Premium","nameTr":"Kredi Kartı Etkisi","aliases":["Pain of Paying","Ödeme Acısı"],"hook":"Paying by card loosens the limit.","en":"In sealed-bid auctions for real items such as sports tickets, people told to pay by credit card offered more than people told to pay in cash. In some cases the bids were up to twice as high. How we pay shapes how much we are willing to pay.","tr":"Spor bileti gibi gerçek ürünlerin satıldığı kapalı zarf açık artırmalarda, kredi kartıyla ödeyeceği söylenenler, nakit ödeyeceği söylenenlerden daha yüksek teklif verdi. Bazı durumlarda teklifler iki katına kadar çıktı. Nasıl ödediğimiz, ne kadar ödemeye razı olduğumuzu şekillendiriyor.","application":"For one week, pay for a single category in cash and compare the total.","reel":"Hook: “Aynı bilet, iki fiyat. Tek fark cebindeki kart.” Nakit sayma sesi ile temassız bip sesini art arda ver.","source":{"authors":"Prelec & Simester","year":2001,"title":"Always Leave Home Without It: A Further Investigation of the Credit-Card Effect on Willingness to Pay","journal":"Marketing Letters","doi":"10.1023/A:1008196717017"}},
  {"id":"watching-eyes","field":"Social Psychology","name":"The Watching-Eyes Effect","nameTr":"İzlenme Etkisi","aliases":["Bağış kutusunun üzerindeki gözler - izlenme etkisi","Watching Eyes"],"hook":"A picture of eyes raised the coffee money.","en":"Above an honesty box in a university coffee room, researchers alternated pictures of flowers and pictures of eyes each week. In the eye weeks people paid nearly three times as much for their drinks. A hint of being watched may be enough to nudge behaviour.","tr":"Araştırmacılar, bir üniversitenin çay ocağındaki dürüstlük kutusunun üstüne her hafta dönüşümlü olarak çiçek ve göz fotoğrafları astı. Göz haftalarında insanlar içecekleri için neredeyse üç kat fazla ödedi. İzlenme ipucu bile davranışı dürtmeye yetiyor olabilir.","application":"Signs with eyes have been tried against littering and bicycle theft. Treat them as an experiment, not a guarantee.","reel":"Hook: “Bu poster seni izlemiyor ama işe yaradı.” Hikâyeyi anlat, sonra ters köşe: büyük analizler ne buldu?","caveat":"Tek bir ofiste yapılmış küçük bir saha çalışması. 2017'de yayımlanan iki meta-analiz, göz görsellerinin cömertliği artırdığına dair kanıt bulmadı.","source":{"authors":"Bateson, Nettle & Roberts","year":2006,"title":"Cues of being watched enhance cooperation in a real-world setting","journal":"Biology Letters","doi":"10.1098/rsbl.2006.0509"},"also":[{"label":"Northover et al., 2017, Evolution and Human Behavior","doi":"10.1016/j.evolhumbehav.2016.07.001"}]},
  {"id":"remote-associates","field":"Creativity Research","name":"Remote Associations","nameTr":"Uzak Çağrışımlar","aliases":["Remote Associates Test","Uzak Çağrışımlar Testi"],"hook":"New ideas join things that sit far apart.","en":"Mednick described creative thinking as forming associative elements into new combinations that are useful in some way. The more distant the elements, the more creative the result. His idea led to a well-known test: find one word that links three unrelated ones.","tr":"Mednick yaratıcı düşünmeyi, çağrışım öğelerini bir biçimde işe yarayan yeni birleşimlere dönüştürmek olarak tanımladı. Öğeler birbirinden ne kadar uzaksa sonuç o kadar yaratıcıydı. Bu fikir ünlü bir teste yol açtı: ilgisiz üç kelimeyi bağlayan tek kelimeyi bul.","application":"Stuck on a brief? Pick two unrelated objects in the room and force a link with your problem.","reel":"Hook: “Diş, saç, resim. Üçünü bağlayan kelime ne?” Cevap: fırça. İzleyiciden kendi üçlüsünü yorumlara yazmasını iste.","caveat":"Bu bir kuram makalesi. Test, yaratıcılığın tamamını değil, tek bir doğru cevaba ulaşma yönünü ölçer.","source":{"authors":"Mednick","year":1962,"title":"The associative basis of the creative process","journal":"Psychological Review","doi":"10.1037/h0048850"}},
]

// ───────────────────────── Tarih ve durum ─────────────────────────

function dayKey(date) {
  const p = (n) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}

function nextMidnight(now) {
  // Gece yarısından bir dakika sonrası, yerel saatle.
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 1)
}

function statePath() {
  const fm = FileManager.local()
  return fm.joinPath(fm.documentsDirectory(), CONFIG.stateFile)
}

function loadState() {
  const fm = FileManager.local()
  for (const path of [statePath(), statePath() + ".bak"]) {
    try {
      if (!fm.fileExists(path)) continue
      const s = JSON.parse(fm.readString(path))
      if (s && s.days && typeof s.days === "object") return { days: s.days, notion: s.notion || {} }
    } catch (e) {
      console.warn(`State file unreadable: ${e}`)
    }
  }
  return { days: {}, notion: {} }
}

function saveState(state) {
  const fm = FileManager.local()
  const json = JSON.stringify(state)
  fm.writeString(statePath(), json)
  fm.writeString(statePath() + ".bak", json)
}

// Aynı gün hep aynı kavram. Yeni günde: hiç gösterilmemiş ilk kavram; hepsi
// gösterildiyse en uzun süredir görülmeyen. Sonuç yalnızca geçmişe bağlı olduğu
// için aynı anda yenilenen iki widget farklı kavram seçemez.
function pickConcept(days, key) {
  const known = CONCEPTS.find((c) => c.id === days[key])
  if (known) return known
  const last = {}
  for (const d of Object.keys(days).sort()) last[days[d]] = d
  return CONCEPTS.reduce((best, c) => ((last[c.id] || "") < (last[best.id] || "") ? c : best))
}

function today(now = new Date()) {
  const key = dayKey(now)
  const state = loadState()
  const concept = pickConcept(state.days, key)
  if (state.days[key] !== concept.id) {
    state.days[key] = concept.id
    try {
      saveState(state)
    } catch (e) {
      // Diske yazılamıyorsa geçmiş ilerlemez; takvim gününe göre seçmek yine her gün yeni kavram verir.
      console.warn(`State not saved: ${e}`)
      return { concept: byCalendar(now), issue: null }
    }
  }
  return { concept, issue: issueNumber(state, key) }
}

function byCalendar(now) {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000)
  return CONCEPTS[day % CONCEPTS.length]
}

function issueNumber(state, key) {
  return Object.keys(state.days).sort().indexOf(key) + 1
}

function issueLabel(issue) {
  return issue ? `No. ${String(issue).padStart(3, "0")}` : "The Daily Brain"
}

// ───────────────────────── Tasarım ─────────────────────────

const INK = "#2B2930"
const MUTED = "#6A6572"
const PLUM = "#75678F"
const IVORY = "#F6F1E6"
const LAVENDER = "#D3CBE0"

// Tek sayılı günler fildişi kart, çift sayılı günler lavanta kart.
function themeFor(issue) {
  return (issue || 1) % 2 ? { card: IVORY, plate: LAVENDER } : { card: LAVENDER, plate: IVORY }
}

const color = (hex, alpha = 1) => new Color(hex, alpha)
const serif = (size) => new Font("Georgia-Bold", size)
const serifItalic = (size) => new Font("Georgia-Italic", size)
const sans = (size) => new Font("HelveticaNeue", size)
const sansMedium = (size) => new Font("HelveticaNeue-Medium", size)

// iOS, satıra sığmayan uzun kelimeyi küçültmek yerine ortasından böler.
// Bu yüzden başlık boyu en uzun kelimeye göre seçilir.
function titleFont(name, size, width) {
  const longest = Math.max(...name.split(/[\s-]/).map((word) => word.length))
  return serif(Math.min(size, Math.floor((width / (longest * 0.6)) * 2) / 2))
}

function citation(c) {
  // Dört ve daha çok yazarda dar alana ilk isim sığar; tam liste ayrıntı görünümündedir.
  const names = c.source.authors.split(/, | & /)
  return `${names.length > 3 ? `${names[0]} et al.` : c.source.authors}, ${c.source.year}`
}

// ───────────────────────── Çizimler ─────────────────────────
// Her kavramın 100×100'lük bir alanda kendi çizimi var. Arka plan saydam:
// iOS'un renkli/şeffaf ana ekran modlarında da okunur kalır.

function pen(size, paper) {
  const k = size / 100
  const ctx = new DrawContext()
  ctx.size = new Size(size, size)
  ctx.opaque = false
  ctx.respectScreenScale = true
  const rect = (x, y, w, h) => new Rect(x * k, y * k, w * k, h * k)
  const pt = ([x, y]) => new Point(x * k, y * k)
  const stroke = (col, w, a) => {
    ctx.setStrokeColor(color(col, a))
    ctx.setLineWidth(w * k)
  }
  const d = {
    ctx,
    paper,
    dot(x, y, r, col = INK, a = 1) {
      ctx.setFillColor(color(col, a))
      ctx.fillEllipse(rect(x - r, y - r, r * 2, r * 2))
    },
    ring(x, y, r, col = INK, w = 1, a = 1) {
      stroke(col, w, a)
      ctx.strokeEllipse(rect(x - r, y - r, r * 2, r * 2))
    },
    oval(x, y, rx, ry, col = INK, w = 0, a = 1) {
      const box = rect(x - rx, y - ry, rx * 2, ry * 2)
      if (w) {
        stroke(col, w, a)
        ctx.strokeEllipse(box)
      } else {
        ctx.setFillColor(color(col, a))
        ctx.fillEllipse(box)
      }
    },
    box(x, y, w, h, col = INK, a = 1) {
      ctx.setFillColor(color(col, a))
      ctx.fillRect(rect(x, y, w, h))
    },
    frame(x, y, w, h, col = INK, lw = 1, a = 1) {
      stroke(col, lw, a)
      ctx.strokeRect(rect(x, y, w, h))
    },
    path(points, col = INK, w = 1, a = 1, closed = false) {
      const p = new Path()
      p.move(pt(points[0]))
      for (const q of points.slice(1)) p.addLine(pt(q))
      if (closed) p.closeSubpath()
      ctx.addPath(p)
      stroke(col, w, a)
      ctx.strokePath()
    },
    shape(points, col = INK, a = 1) {
      const p = new Path()
      p.move(pt(points[0]))
      for (const q of points.slice(1)) p.addLine(pt(q))
      p.closeSubpath()
      ctx.addPath(p)
      ctx.setFillColor(color(col, a))
      ctx.fillPath()
    },
    line(x1, y1, x2, y2, col = INK, w = 1, a = 1) {
      d.path([[x1, y1], [x2, y2]], col, w, a)
    },
    dash(x1, y1, x2, y2, col = INK, w = 1, n = 9) {
      for (let i = 0; i < n; i++) {
        const t0 = i / n
        const t1 = (i + 0.5) / n
        d.line(x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0, x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1, col, w)
      }
    },
    plot(f, x0, x1, col = INK, w = 1, a = 1) {
      const pts = []
      for (let i = 0; i <= 48; i++) {
        const x = x0 + ((x1 - x0) * i) / 48
        pts.push([x, f(x)])
      }
      d.path(pts, col, w, a)
    },
    arc(cx, cy, r, from, to, col = INK, w = 1) {
      const pts = []
      for (let i = 0; i <= 24; i++) {
        const t = ((from + ((to - from) * i) / 24) * Math.PI) / 180
        pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)])
      }
      d.path(pts, col, w)
    },
  }
  return d
}

const range = (n) => Array.from({ length: n }, (_, i) => i)
const polar = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)]

const ART = {
  "reward-prediction-error": (d) => {
    // Üç satır: beklenmedik ödül, işarete kayan yanıt, gelmeyen ödül.
    const rows = [[24, 66, 1], [54, 32, 1], [84, 66, -1]]
    for (const [y, at, sign] of rows) {
      for (const i of range(21)) {
        const x = 10 + i * 4
        const near = Math.abs(x - at) < 7
        const h = near ? (sign > 0 ? 18 - Math.abs(x - at) : 0) : 4
        if (h) d.line(x, y, x, y - h, near ? PLUM : INK, near ? 2 : 1)
      }
    }
  },
  "von-restorff-effect": (d) => {
    for (const r of range(5)) for (const c of range(5)) {
      if (r === 3 && c === 1) d.dot(14 + c * 18, 14 + r * 18, 8, PLUM)
      else d.ring(14 + c * 18, 14 + r * 18, 4.5)
    }
  },
  "loss-aversion": (d) => {
    d.line(8, 50, 92, 50, INK, 0.7)
    d.line(50, 8, 50, 92, INK, 0.7)
    d.plot((x) => 50 - 3.4 * Math.pow(x - 50, 0.55), 50, 90, INK, 2)
    d.plot((x) => 50 + 7.0 * Math.pow(50 - x, 0.48), 14, 50, PLUM, 3)
    d.dot(50, 50, 2.4)
  },
  "ikea-effect": (d) => {
    const slab = (y, col, a) => d.shape([[50, y - 13], [88, y], [50, y + 13], [12, y]], col, a)
    d.dash(50, 14, 50, 86, INK, 0.8, 14)
    slab(78, INK, 1)
    slab(52, PLUM, 1)
    d.path([[50, 13], [88, 26], [50, 39], [12, 26]], INK, 1.4, 1, true)
  },
  "spotlight-effect": (d) => {
    d.shape([[50, 6], [78, 84], [22, 84]], d.paper, 0.75)
    d.oval(50, 84, 28, 7, PLUM)
    d.dot(50, 62, 5)
    d.line(50, 68, 50, 83, INK, 3)
    for (const x of [6, 14, 86, 94]) d.ring(x, 74, 2.6, INK, 0.9)
  },
  "subtraction-neglect": (d) => {
    for (const r of range(3)) for (const c of range(3)) {
      const x = 14 + c * 26
      const y = 14 + r * 26
      if (r === 1 && c === 2) d.frame(x + 1, y + 1, 18, 18, PLUM, 1)
      else d.box(x, y, 20, 20, INK)
    }
  },
  "place-cells": (d) => {
    d.frame(8, 8, 84, 84, INK, 1.2)
    const pts = range(150).map((i) => [50 + 36 * Math.sin(i * 0.13), 50 + 35 * Math.sin(i * 0.097 + 0.8)])
    d.path(pts, INK, 0.7, 0.75)
    for (const [x, y] of [[66, 32], [70, 38], [62, 38], [73, 30], [67, 26], [60, 30], [76, 37], [68, 44]]) d.dot(x, y, 3.2, PLUM)
  },
  "testing-effect": (d) => {
    d.line(10, 90, 92, 90, INK, 0.8)
    d.plot((x) => 84 - 66 * Math.exp(-(x - 10) / 24), 10, 92, INK, 1.4)
    d.plot((x) => 60 - 32 * Math.exp(-(x - 10) / 34), 10, 92, PLUM, 3)
    d.dot(92, 57, 3.6, PLUM)
    d.ring(92, 82, 3, INK, 1.2)
  },
  "anchoring": (d) => {
    d.line(6, 62, 94, 62, INK, 0.9)
    for (const i of range(12)) d.line(6 + i * 8, 62, 6 + i * 8, 66, INK, 0.7)
    d.line(70, 12, 70, 62, PLUM, 3)
    d.dot(70, 12, 6, PLUM)
    const est = [[62, 3.6], [54, 3], [46, 2.4], [39, 1.8], [33, 1.3]]
    for (const [x, r] of est) d.dot(x, 52, r)
    d.ring(14, 52, 4, INK, 1)
  },
  "choice-overload": (d) => {
    for (const r of range(4)) for (const c of range(6)) {
      const few = r === 1 && c === 2
      if (few) d.dot(12.5 + c * 15, 27 + r * 15, 6, PLUM)
      else d.ring(12.5 + c * 15, 27 + r * 15, 5.4, INK, 1)
    }
  },
  "bystander-effect": (d) => {
    for (const i of range(10)) {
      const [x, y] = polar(50, 50, 38, i * 36)
      d.dot(x, y, 5)
    }
    d.ring(50, 50, 20, INK, 0.6)
    d.dot(50, 50, 6, PLUM)
  },
  "functional-fixedness": (d) => {
    d.line(8, 58, 92, 58, INK, 0.8)
    d.box(26, 58, 48, 26, PLUM)
    d.box(45, 26, 10, 32, INK)
    d.line(50, 26, 50, 21, INK, 1)
    d.oval(50, 15, 3.4, 6.5, d.paper)
    d.oval(50, 15, 3.4, 6.5, INK, 0.9)
  },
  "taxi-driver-hippocampus": (d) => {
    for (const p of [14, 32, 50, 68, 86]) d.line(p, 8, p, 92, INK, 0.7, 0.8)
    for (const p of [14, 32, 50, 68, 86]) d.line(8, p, 92, p, INK, 0.7, 0.8)
    d.line(8, 78, 92, 22, INK, 0.7, 0.8)
    d.path([[14, 86], [14, 50], [50, 50], [50, 32], [68, 32], [68, 14], [86, 14]], PLUM, 3.4)
    d.dot(14, 86, 4)
    d.dot(86, 14, 4)
  },
  "inattentional-blindness": (d) => {
    d.oval(56, 52, 24, 38, PLUM, 0, 0.45)
    const dots = [[14, 20], [34, 12], [24, 42], [46, 30], [70, 18], [86, 34], [16, 68], [40, 60], [62, 48], [82, 62], [30, 86], [56, 80], [78, 88]]
    for (const [x, y] of dots) d.ring(x, y, 4.6, INK, 1.2)
    d.path([[14, 20], [24, 42], [40, 60], [62, 48], [86, 34]], INK, 0.7)
  },
  "default-effect": (d) => {
    d.box(16, 22, 22, 22, PLUM)
    d.path([[21, 33], [26, 38], [33, 28]], d.paper, 2.4)
    d.line(48, 33, 88, 33, INK, 2)
    d.frame(17, 59, 20, 20, INK, 1.2)
    d.line(48, 69, 76, 69, INK, 1)
  },
  "decoy-effect": (d) => {
    d.path([[12, 8], [12, 88], [92, 88]], INK, 0.9)
    d.dot(32, 28, 6)
    d.dot(72, 60, 9, PLUM)
    d.ring(60, 73, 5, INK, 1)
    d.dash(60, 73, 72, 60, INK, 0.8, 4)
  },
  "mere-exposure": (d) => {
    for (const i of range(5)) {
      const alpha = 0.15 + i * 0.2
      d.dot(20 + i * 15, 50, 15, i === 4 ? PLUM : INK, i === 4 ? 1 : alpha)
    }
    for (const i of range(5)) d.ring(20 + i * 15, 50, 15, INK, 0.7)
  },
  "walking-and-creativity": (d) => {
    for (const i of range(6)) {
      const side = i % 2 ? 7 : -7
      d.oval(14 + i * 13 + side * 0.5, 82 - i * 10 + side, 3.4, 5.4, INK)
    }
    for (const a of range(9)) {
      const [x, y] = polar(84, 18, 5, a * 40)
      const [x2, y2] = polar(84, 18, 12, a * 40)
      d.line(x, y, x2, y2, PLUM, 1.6)
    }
  },
  "memory-reconsolidation": (d) => {
    d.arc(48, 52, 32, 10, 290, INK, 5)
    d.arc(54, 45, 32, 300, 358, PLUM, 5)
    d.arc(48, 52, 21, 0, 360, INK, 0.7)
    d.dot(48, 52, 3)
  },
  "mcgurk-effect": (d) => {
    const lip = (s) => (x) => 60 + s * 17 * Math.sin(((x - 16) / 68) * Math.PI)
    d.plot(lip(-1), 16, 84, INK, 2)
    d.plot(lip(1), 16, 84, INK, 2)
    d.plot((x) => 60 - 3 * Math.sin(((x - 16) / 68) * Math.PI * 2), 16, 84, INK, 1)
    d.plot((x) => 22 + 10 * Math.sin((x - 8) * 0.45) * Math.sin(((x - 8) / 84) * Math.PI), 8, 92, PLUM, 2.2)
  },
  "endowment-effect": (d) => {
    d.ring(68, 56, 12, PLUM, 4)
    d.box(28, 36, 38, 42, PLUM)
    d.line(18, 82, 80, 82, INK, 1)
    d.line(36, 28, 36, 16, INK, 1.4)
    d.line(47, 28, 47, 10, INK, 1.4)
    d.line(58, 28, 58, 16, INK, 1.4)
  },
  "price-placebo": (d) => {
    const glass = (x, fill) => {
      d.shape([[x - 13, 34], [x + 13, 34], [x + 8, 52], [x, 56], [x - 8, 52]], fill)
      d.path([[x - 15, 20], [x - 13, 38], [x - 8, 52], [x, 56], [x + 8, 52], [x + 13, 38], [x + 15, 20]], INK, 1.3)
      d.line(x, 56, x, 82, INK, 1.3)
      d.line(x - 10, 82, x + 10, 82, INK, 1.3)
    }
    glass(28, INK)
    glass(72, PLUM)
    d.line(62, 10, 82, 10, PLUM, 2.4)
    d.line(26, 10, 30, 10, INK, 2.4)
  },
  "false-consensus": (d) => {
    const at = [[50, 50], [18, 18], [50, 12], [82, 18], [88, 50], [82, 82], [50, 88], [18, 82], [12, 50]]
    for (const [x, y] of at.slice(1)) d.line(50, 50, x, y, INK, 0.7)
    for (const [x, y] of at.slice(1)) {
      d.dot(x, y, 7, d.paper)
      d.ring(x, y, 7, PLUM, 1.4)
    }
    d.dot(50, 50, 9, PLUM)
  },
  "einstellung-effect": (d) => {
    d.path([[14, 70], [14, 14], [86, 14], [86, 40], [36, 40], [36, 88], [86, 88], [86, 70]], INK, 2)
    d.dash(20, 70, 80, 70, PLUM, 2.6, 9)
    d.dot(14, 70, 5)
    d.dot(86, 70, 5, PLUM)
  },
  "rubber-hand-illusion": (d) => {
    const hand = (x, s, col, w) => {
      const tips = [[-14, 40], [-7, 20], [0, 14], [7, 19], [14, 30]]
      for (const [dx, y] of tips) d.line(x + s * dx, y, x + s * dx * 0.75, 62, col, w)
      d.shape([[x - 14, 58], [x + 14, 58], [x + 9, 84], [x - 9, 84]], col)
    }
    hand(26, 1, INK, 5)
    hand(74, -1, PLUM, 5)
    d.dash(50, 10, 50, 90, INK, 0.9, 12)
  },
  "serial-position-effect": (d) => {
    const ys = [34, 46, 56, 62, 65, 66, 64, 58, 44, 28, 14]
    d.line(8, 88, 92, 88, INK, 0.8)
    ys.forEach((y, i) => {
      const x = 10 + i * 8
      d.line(x, 88, x, y, INK, 0.6)
      d.dot(x, y, i < 2 || i > 8 ? 4 : 2.6, i < 2 || i > 8 ? PLUM : INK)
    })
  },
  "present-bias": (d) => {
    const hs = [74, 40, 36, 32, 29, 26, 23]
    hs.forEach((h, i) => d.box(10 + i * 12, 88 - h, 7, h, i ? INK : PLUM))
    d.line(6, 88, 94, 88, INK, 0.8)
  },
  "goal-gradient": (d) => {
    const xs = [8, 27, 43, 56, 66, 74]
    d.line(8, 50, 80, 50, INK, 0.7)
    xs.forEach((x) => d.dot(x, 50, 3.4))
    d.ring(86, 50, 11, PLUM, 2)
    d.dot(86, 50, 5, PLUM)
  },
  "pluralistic-ignorance": (d) => {
    for (const r of range(3)) for (const c of range(3)) {
      d.dot(20 + c * 30, 20 + r * 30, 11.5, INK)
      d.dot(20 + c * 30, 20 + r * 30, 4, d.paper)
    }
    d.ring(50, 50, 14, PLUM, 2)
  },
  "production-blocking": (d) => {
    for (const i of range(7)) d.line(8, 14 + i * 12, 56, 50, INK, 1)
    for (const i of range(7)) d.dot(8, 14 + i * 12, 3)
    d.line(56, 8, 56, 45, INK, 3)
    d.line(56, 55, 56, 92, INK, 3)
    d.line(56, 50, 84, 50, PLUM, 3)
    d.dot(86, 50, 6, PLUM)
  },
  "default-mode-network": (d) => {
    d.oval(50, 48, 42, 32, INK, 1.2)
    const n = [[20, 44], [36, 28], [58, 24], [76, 42], [66, 62], [42, 66], [48, 46]]
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 0], [6, 2], [6, 4], [6, 3], [6, 5]]) d.line(...n[a], ...n[b], INK, 0.7)
    n.forEach(([x, y], i) => d.dot(x, y, i === 6 ? 6 : 3.6, PLUM))
  },
  "misinformation-effect": (d) => {
    const c = [44, 46]
    const spokes = [8, 46, 88, 130, 172, 214, 262, 312]
    for (const a of spokes) d.path([c, polar(...c, 26, a + 4), polar(...c, 50, a)], INK, 1)
    for (const r of [13, 27]) d.path(spokes.map((a, i) => polar(...c, r + (i % 3) * 3, a + 2)), r === 13 ? PLUM : INK, r === 13 ? 2.2 : 0.9, 1, true)
    d.dot(...c, 3.4, PLUM)
  },
  "peak-end-rule": (d) => {
    const f = (x) => 80 - 56 * Math.exp(-Math.pow((x - 40) / 14, 2)) - 26 * Math.exp(-Math.pow((x - 92) / 18, 2))
    d.line(8, 88, 92, 88, INK, 0.8)
    d.plot(f, 8, 92, INK, 1.6)
    d.dot(40, 24, 5, PLUM)
    d.dot(92, 54, 5, PLUM)
  },
  "credit-card-premium": (d) => {
    for (const i of range(4)) {
      d.oval(74, 84 - i * 7, 16, 5, d.paper)
      d.oval(74, 84 - i * 7, 16, 5, INK, 1)
    }
    d.shape([[8, 26], [74, 14], [82, 52], [16, 64]], PLUM)
    d.shape([[10, 34], [75.6, 22], [77.4, 31], [11.8, 43]], INK)
  },
  "watching-eyes": (d) => {
    const lid = (s) => (x) => 50 + s * 24 * Math.sin(((x - 8) / 84) * Math.PI)
    d.plot(lid(-1), 8, 92, INK, 2)
    d.plot(lid(1), 8, 92, INK, 2)
    d.dot(50, 50, 16, PLUM)
    d.dot(50, 50, 7)
    d.dot(55, 45, 2.4, d.paper)
  },
  "remote-associates": (d) => {
    const far = [[14, 22], [88, 34], [36, 88]]
    for (const [x, y] of far) {
      d.line(52, 48, x, y, PLUM, 1.6)
      d.ring(x, y, 7, INK, 1.4)
    }
    d.dot(52, 48, 8, PLUM)
  },
}

function artImage(concept, size, paper) {
  try {
    const d = pen(size, paper)
    ART[concept.id](d)
    return d.ctx.getImage()
  } catch (e) {
    console.warn(`No illustration for ${concept.id}: ${e}`)
    return null
  }
}

// ───────────────────────── Widget ─────────────────────────

function put(stack, text, font, hex = INK, lines = 1, minScale = 1) {
  const t = stack.addText(text)
  t.font = font
  t.textColor = color(hex)
  t.lineLimit = lines
  t.minimumScaleFactor = minScale
  return t
}

function putArt(stack, concept, size, paper) {
  const img = artImage(concept, size, paper)
  if (!img) return
  const w = stack.addImage(img)
  w.imageSize = new Size(size, size)
}

function detailURL(concept) {
  const base = URLScheme.forRunningScript()
  return `${base}${base.includes("?") ? "&" : "?"}view=detail&id=${encodeURIComponent(concept.id)}`
}

function buildWidget(family, { concept, issue }) {
  const theme = themeFor(issue)
  const w = new ListWidget()
  w.backgroundColor = color(theme.card)
  w.url = detailURL(concept)
  w.refreshAfterDate = nextMidnight(new Date())
  if (family === "small") buildSmall(w, concept, issue, theme)
  else if (family === "large" || family === "extraLarge") buildLarge(w, concept, issue, theme)
  else if (String(family).startsWith("accessory")) put(w, concept.name, sansMedium(13), INK, 2, 0.7)
  else buildMedium(w, concept, issue, theme)
  return w
}

function buildSmall(w, concept, issue, theme) {
  w.setPadding(14, 14, 14, 14)
  const top = w.addStack()
  top.layoutHorizontally()
  top.topAlignContent()
  put(top, issueLabel(issue), sansMedium(9.5), MUTED)
  top.addSpacer()
  putArt(top, concept, 46, theme.plate)
  w.addSpacer()
  put(w, concept.name, titleFont(concept.name, concept.name.length > 18 ? 15 : 17, 128), INK, 3, 0.7)
  w.addSpacer(4)
  put(w, concept.hook, sans(10.5), INK, 3, 0.8)
}

function buildMedium(w, concept, issue, theme) {
  w.setPadding(0, 0, 0, 0)
  const row = w.addStack()
  row.layoutHorizontally()

  const text = row.addStack()
  text.layoutVertically()
  text.setPadding(16, 16, 16, 12)
  put(text, `${issueLabel(issue)}   ${concept.field}`, sansMedium(9.5), MUTED)
  text.addSpacer()
  put(text, concept.name, titleFont(concept.name, 20, 180), INK, 2, 0.7)
  text.addSpacer(5)
  put(text, concept.hook, serifItalic(13), INK, 2, 0.8)
  text.addSpacer()
  put(text, citation(concept), sans(9.5), MUTED, 1, 0.8)

  row.addSpacer(0)
  const plate = row.addStack()
  plate.layoutVertically()
  plate.backgroundColor = color(theme.plate)
  plate.setPadding(0, 14, 0, 14)
  plate.addSpacer()
  putArt(plate, concept, 100, theme.card)
  plate.addSpacer()
}

function buildLarge(w, concept, issue, theme) {
  w.setPadding(16, 18, 16, 18)
  const top = w.addStack()
  top.layoutHorizontally()
  put(top, "The Daily Brain", sansMedium(10.5), INK)
  top.addSpacer()
  put(top, issueLabel(issue), sansMedium(10.5), MUTED)
  w.addSpacer(9)

  const plate = w.addStack()
  plate.layoutHorizontally()
  plate.backgroundColor = color(theme.plate)
  plate.setPadding(9, 0, 9, 0)
  plate.addSpacer()
  putArt(plate, concept, 100, theme.card)
  plate.addSpacer()

  w.addSpacer()
  put(w, concept.name, serif(24), INK, 1, 0.65)
  w.addSpacer(6)
  put(w, concept.en, sans(13), INK, 9, 0.8)
  w.addSpacer()
  const foot = w.addStack()
  foot.layoutHorizontally()
  put(foot, citation(concept), sans(9.5), MUTED, 1, 0.8)
  foot.addSpacer(10)
  put(foot, concept.field, sans(9.5), MUTED)
}

function fallbackWidget() {
  // Çizim ya da yerleşim beklenmedik biçimde bozulursa: yalnızca metin.
  const concept = byCalendar(new Date())
  const w = new ListWidget()
  w.backgroundColor = color(IVORY)
  w.refreshAfterDate = nextMidnight(new Date())
  const name = w.addText(concept.name)
  name.font = Font.boldSystemFont(17)
  name.textColor = color(INK)
  const hook = w.addText(concept.hook)
  hook.font = Font.systemFont(12)
  hook.textColor = color(INK)
  return w
}

// ───────────────────────── Notion ─────────────────────────

const TEMA = {
  "Neuroscience": "Nörobilim",
  "Cognitive Psychology": "Psikoloji",
  "Behavioral Economics": "Psikoloji",
  "Consumer Behavior": "Nöropazarlama",
  "Social Psychology": "Psikoloji",
  "Creativity Research": "Yaratıcılık",
}

class NotionError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function notion(method, path, body) {
  if (!Keychain.contains(CONFIG.tokenKey)) {
    throw new NotionError("Notion is not connected yet. Open Scriptable, run The Daily Brain and choose Notion setup.")
  }
  const r = new Request(`https://api.notion.com/v1/${path}`)
  r.method = method
  r.timeoutInterval = 20
  r.headers = {
    "Authorization": `Bearer ${Keychain.get(CONFIG.tokenKey)}`,
    "Notion-Version": CONFIG.notionVersion,
    "Content-Type": "application/json",
  }
  if (body) r.body = JSON.stringify(body)
  let json
  try {
    json = await r.loadJSON()
  } catch (e) {
    const status = r.response && r.response.statusCode
    if (!status) throw new NotionError("No connection. Nothing was lost: try again when you are online.")
    throw new NotionError(`Notion sent an unreadable answer (${status}). Try again later.`, status)
  }
  const status = r.response.statusCode
  if (status >= 200 && status < 300) return json
  const known = {
    401: "Notion rejected the token. It may have expired or been revoked: run Notion setup again with a new one.",
    403: "The Notion connection is missing a permission. It needs to read, insert and update content.",
    404: "Notion cannot find the content database. In Notion, give your connection access to it.",
    429: "Notion is busy. Wait a minute and try again.",
  }
  throw new NotionError(known[status] || `Notion error ${status}: ${json.message || "unknown"}`, status)
}

// Karşılaştırma için: küçük harf, aksansız, noktalamasız. "İzlenme Etkisi" = "izlenme etkisi".
function fold(text) {
  return String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^the /, "")
}

function sameTopic(concept, title) {
  const names = new Set([concept.name, concept.nameTr, `${concept.nameTr} (${concept.name})`, ...concept.aliases].map(fold))
  // "Pratfall Effect — Çerez videosu" gibi başlıklarda her parça ayrıca denenir.
  const parts = [title, ...title.split(/[|—:()]| [-–] /)].map(fold).filter(Boolean)
  return parts.some((p) => names.has(p))
}

function pageTitle(page) {
  const prop = Object.values(page.properties || {}).find((p) => p.type === "title")
  return prop ? prop.title.map((t) => t.plain_text).join("") : ""
}

async function findExisting(concept) {
  let cursor
  do {
    const body = { page_size: 100 }
    if (cursor) body.start_cursor = cursor
    const res = await notion("POST", `data_sources/${CONFIG.dataSourceId}/query`, body)
    const hit = res.results.find((p) => sameTopic(concept, pageTitle(p)))
    if (hit) return hit
    cursor = res.has_more ? res.next_cursor : null
  } while (cursor)
  return null
}

const rich = (content, extra = {}) => ({
  type: "text",
  text: { content, link: extra.link ? { url: extra.link } : null },
  annotations: { bold: !!extra.bold, italic: !!extra.italic, color: extra.color || "default" },
})
const block = (type, ...spans) => ({ object: "block", type, [type]: { rich_text: spans } })
const doiURL = (doi) => `https://doi.org/${doi}`
const marker = (concept) => `The Daily Brain · ${concept.id}`

function researchBlocks(c) {
  const src = c.source
  const out = [
    block("paragraph", rich(c.tr)),
    block("quote", rich(c.en, { italic: true })),
    block("bulleted_list_item", rich("Gerçek hayatta: ", { bold: true }), rich(c.application)),
  ]
  if (c.caveat) out.push(block("bulleted_list_item", rich("Dikkat: ", { bold: true }), rich(c.caveat)))
  out.push(block("bulleted_list_item", rich("Kaynak: ", { bold: true }), rich(`${src.authors} (${src.year}). ${src.title}. ${src.journal}. `), rich(doiURL(src.doi), { link: doiURL(src.doi) })))
  for (const a of c.also || []) out.push(block("bulleted_list_item", rich("Ek kaynak: ", { bold: true }), rich(`${a.label}. `), rich(doiURL(a.doi), { link: doiURL(a.doi) })))
  return out
}

function newPageBlocks(c) {
  return [
    block("heading_3", rich("Araştırma ve kaynaklar")),
    ...researchBlocks(c),
    block("heading_3", rich("Hook ve ana fikir")),
    block("paragraph", rich(c.reel)),
    block("heading_3", rich("Senaryo / slayt planı")),
    block("paragraph"),
    block("heading_3", rich("Yayın ve öğrenimler")),
    block("paragraph"),
    block("paragraph", rich(marker(c), { color: "gray" })),
  ]
}

function appendBlocks(c) {
  return [
    block("heading_3", rich("The Daily Brain notu")),
    ...researchBlocks(c),
    block("bulleted_list_item", rich("Reels açısı: ", { bold: true }), rich(c.reel)),
    block("paragraph", rich(marker(c), { color: "gray" })),
  ]
}

function pageProperties(c, schema) {
  const props = {}
  const titleName = Object.keys(schema).find((n) => schema[n].type === "title")
  props[titleName] = { title: [rich(`${c.nameTr} (${c.name})`)] }
  // Yalnızca veritabanında gerçekten var olan alan ve seçenekler yazılır; yeni seçenek yaratılmaz.
  const select = (name, value) => {
    const p = schema[name]
    if (p && p.type === "select" && p.select.options.some((o) => o.name === value)) props[name] = { select: { name: value } }
  }
  select("Aşama", "Fikir")
  select("Format", "Reels")
  select("Tema", TEMA[c.field])
  const next = schema["Sonraki adım"]
  if (next && next.type === "rich_text") {
    props["Sonraki adım"] = { rich_text: [rich("Kaynağı aç ve oku; Reels açısını kendi hayatından tek bir örnekle somutlaştır.")] }
  }
  return props
}

function remember(concept, page) {
  try {
    const state = loadState()
    state.notion[concept.id] = { id: page.id, url: page.url }
    saveState(state)
  } catch (e) {
    console.warn(`Notion link not stored locally: ${e}`)
  }
}

async function saveToNotion(concept) {
  // 1) Bu telefondan kaydedildiyse, başlığı sonradan değişmiş olsa bile sayfayı tanı.
  const known = loadState().notion[concept.id]
  if (known) {
    try {
      const page = await notion("GET", `pages/${known.id}`)
      if (!page.in_trash && !page.archived) return { kind: "saved", url: page.url }
    } catch (e) {
      if (e.status !== 404) throw e
    }
  }
  // 2) Başlıklarda ara. Arama başarısız olursa hata yükselir ve hiçbir şey oluşturulmaz.
  const existing = await findExisting(concept)
  if (existing) return { kind: "exists", url: existing.url, id: existing.id, title: pageTitle(existing) }
  // 3) Oluştur.
  const source = await notion("GET", `data_sources/${CONFIG.dataSourceId}`)
  const page = await notion("POST", "pages", {
    parent: { type: "data_source_id", data_source_id: CONFIG.dataSourceId },
    properties: pageProperties(concept, source.properties),
    children: newPageBlocks(concept),
  })
  remember(concept, page)
  return { kind: "created", url: page.url }
}

async function appendToNotion(concept, found) {
  let cursor
  do {
    const res = await notion("GET", `blocks/${found.id}/children?page_size=100${cursor ? `&start_cursor=${encodeURIComponent(cursor)}` : ""}`)
    for (const b of res.results) {
      const spans = (b[b.type] && b[b.type].rich_text) || []
      if (spans.map((t) => t.plain_text).join("") === marker(concept)) {
        remember(concept, found)
        return { kind: "saved", url: found.url }
      }
    }
    cursor = res.has_more ? res.next_cursor : null
  } while (cursor)
  await notion("PATCH", `blocks/${found.id}/children`, { children: appendBlocks(concept) })
  remember(concept, found)
  return { kind: "appended", url: found.url }
}

async function setupNotion() {
  const ask = new Alert()
  ask.title = "Notion setup"
  ask.message = "Paste the access token of your Notion connection. It is stored only in this iPhone's Keychain."
  ask.addSecureTextField("Token")
  ask.addAction("Save and test")
  if (Keychain.contains(CONFIG.tokenKey)) ask.addDestructiveAction("Remove saved token")
  ask.addCancelAction("Cancel")
  const choice = await ask.presentAlert()
  if (choice === -1) return
  if (choice === 1) {
    Keychain.remove(CONFIG.tokenKey)
    return tell("Token removed", "The Daily Brain can no longer reach Notion.")
  }
  const token = ask.textFieldValue(0).trim()
  if (!token) return tell("No token entered", "Nothing was changed.")
  Keychain.set(CONFIG.tokenKey, token)
  try {
    const source = await notion("GET", `data_sources/${CONFIG.dataSourceId}`)
    const name = (source.title || []).map((t) => t.plain_text).join("").trim()
    await tell("Connected", `The token works and can read “${name}”.`)
  } catch (e) {
    await tell("Token saved, but the test failed", e.message)
  }
}

async function tell(title, message) {
  const a = new Alert()
  a.title = title
  a.message = message
  a.addCancelAction("OK")
  await a.presentAlert()
}

// ───────────────────────── Ayrıntı görünümü ─────────────────────────

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch])

function detailHTML(c, issue) {
  const theme = themeFor(issue)
  const img = artImage(c, 260, theme.card)
  const art = img ? `<div class="plate"><img alt="" src="data:image/png;base64,${Data.fromPNG(img).toBase64String()}"></div>` : ""
  const s = c.source
  const also = (c.also || []).map((a) => `<p><a href="${esc(doiURL(a.doi))}">${esc(a.label)}</a></p>`).join("")
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>
:root { color-scheme: light; }
* { box-sizing: border-box; margin: 0; }
body { background: ${theme.card}; color: ${INK}; font: 17px/1.5 "Helvetica Neue", Helvetica, Arial, sans-serif; padding: 22px 22px calc(112px + env(safe-area-inset-bottom)); -webkit-text-size-adjust: 100%; }
main { max-width: 620px; margin: 0 auto; }
.top { display: flex; justify-content: space-between; font-size: 13px; font-weight: 500; margin-bottom: 14px; }
.top span:last-child, .field { color: #5C5764; }
.plate { background: ${theme.plate}; display: flex; justify-content: center; padding: 30px; }
.plate img { width: 210px; height: 210px; }
.field { font-size: 14px; margin-top: 24px; }
h1 { font: 700 38px/1.08 Georgia, serif; letter-spacing: -0.01em; margin: 4px 0 12px; text-wrap: balance; }
.hook { font: italic 21px/1.35 Georgia, serif; margin-bottom: 20px; text-wrap: balance; }
section { border-top: 1px solid ${INK}; margin-top: 30px; padding-top: 12px; }
h2 { font-size: 15px; font-weight: 700; margin-bottom: 8px; }
h3 { font: 700 25px/1.15 Georgia, serif; margin-bottom: 10px; }
section p + p { margin-top: 8px; }
a { color: ${INK}; text-decoration-thickness: 1px; text-underline-offset: 3px; overflow-wrap: anywhere; }
.bar { position: fixed; left: 0; right: 0; bottom: 0; background: ${theme.card}; border-top: 1px solid ${INK}; padding: 12px 22px calc(12px + env(safe-area-inset-bottom)); }
.bar div { max-width: 620px; margin: 0 auto; }
#status { font-size: 14px; line-height: 1.4; margin-bottom: 10px; }
#status:empty { display: none; }
.actions { display: flex; gap: 10px; }
.actions a { flex: 1; min-height: 48px; display: flex; align-items: center; justify-content: center; text-align: center; text-decoration: none; font-weight: 500; font-size: 16px; line-height: 1.2; padding: 6px 10px; border: 1px solid ${INK}; }
.actions a.primary { background: ${INK}; color: ${IVORY}; }
.actions a.primary:active { background: ${PLUM}; }
.busy a { pointer-events: none; opacity: .45; }
</style></head><body><main>
<div class="top"><span>The Daily Brain</span><span>${esc(issueLabel(issue))}</span></div>
${art}
<p class="field">${esc(c.field)}</p>
<h1>${esc(c.name)}</h1>
<p class="hook">${esc(c.hook)}</p>
<p>${esc(c.en)}</p>
<section><h2>In the real world</h2><p>${esc(c.application)}</p></section>
<section lang="tr"><h2>Türkçe</h2><h3>${esc(c.nameTr)}</h3><p>${esc(c.tr)}</p></section>
<section lang="tr"><h2>Reels açısı</h2><p>${esc(c.reel)}</p></section>
${c.caveat ? `<section lang="tr"><h2>Dikkat</h2><p>${esc(c.caveat)}</p></section>` : ""}
<section><h2>Source</h2><p>${esc(s.authors)} (${s.year}). ${esc(s.title)}. <em>${esc(s.journal)}</em>.</p><p><a href="${esc(doiURL(s.doi))}">doi.org/${esc(s.doi)}</a></p>${also}</section>
</main>
<div class="bar"><div><p id="status" role="status"></p><div class="actions" id="actions"><a class="primary" href="dailybrain://save">Save to Notion</a></div></div></div>
<script>
function show(message, buttons, busy) {
  document.getElementById("status").textContent = message;
  var box = document.getElementById("actions");
  box.className = busy ? "actions busy" : "actions";
  if (!buttons) return;
  box.textContent = "";
  buttons.forEach(function (b) {
    var a = document.createElement("a");
    a.href = b.href; a.textContent = b.label; if (b.primary) a.className = "primary";
    box.appendChild(a);
  });
}
</script></body></html>`
}

async function showDetail(concept, issue) {
  const view = new WebView()
  let busy = false
  let found = null

  const show = (message, buttons, isBusy = false) =>
    view.evaluateJavaScript(`show(${JSON.stringify(message)}, ${JSON.stringify(buttons || null)}, ${isBusy}); 0`).catch((e) => console.warn(String(e)))

  const report = (result) => {
    const open = { label: "Open in Notion", href: result.url, primary: true }
    if (result.kind === "created") return show("Saved to Bir Şeyler Anlatıcam.", [open])
    if (result.kind === "saved") return show("Already saved. No second copy was made.", [open])
    if (result.kind === "appended") return show("Added to the existing page.", [open])
    found = result
    return show(`You already have a page on this: “${result.title}”.`, [{ label: "Add to that page", href: "dailybrain://append", primary: true }, { label: "Open it", href: result.url }])
  }

  const act = async (work) => {
    if (busy) return
    busy = true
    try {
      await show("Talking to Notion…", null, true)
      await report(await work())
    } catch (e) {
      await show(e instanceof NotionError ? e.message : `Something went wrong: ${e.message || e}`, null)
    } finally {
      busy = false
    }
  }

  view.shouldAllowRequest = (request) => {
    const url = request.url
    if (url.startsWith("dailybrain://save")) act(() => saveToNotion(concept))
    else if (url.startsWith("dailybrain://append")) found && act(() => appendToNotion(concept, found))
    else if (url.startsWith("https://")) Safari.open(url)
    else return true
    return false
  }

  await view.loadHTML(detailHTML(concept, issue))
  await view.present()
}

// ───────────────────────── Başlangıç ─────────────────────────

async function menu() {
  const card = today()
  const a = new Alert()
  a.title = "The Daily Brain"
  a.message = `${issueLabel(card.issue)}: ${card.concept.name}`
  a.addAction("Open today's card")
  a.addAction("Notion setup")
  a.addAction("Preview small")
  a.addAction("Preview medium")
  a.addAction("Preview large")
  a.addCancelAction("Close")
  const choice = await a.presentSheet()
  if (choice === 0) await showDetail(card.concept, card.issue)
  if (choice === 1) await setupNotion()
  if (choice === 2) await buildWidget("small", card).presentSmall()
  if (choice === 3) await buildWidget("medium", card).presentMedium()
  if (choice === 4) await buildWidget("large", card).presentLarge()
}

async function main() {
  if (config.runsInWidget || config.runsInAccessoryWidget) {
    let widget
    try {
      widget = buildWidget(config.widgetFamily || "medium", today())
    } catch (e) {
      console.error(e)
      widget = fallbackWidget()
    }
    Script.setWidget(widget)
    return
  }
  const query = args.queryParameters || {}
  if (query.view === "detail") {
    // Widget henüz yenilenmemiş olabilir: ekranda hangi kart varsa o açılır.
    const state = loadState()
    const shown = CONCEPTS.find((c) => c.id === query.id)
    const day = shown && Object.keys(state.days).sort().reverse().find((d) => state.days[d] === shown.id)
    if (day) return showDetail(shown, issueNumber(state, day))
    if (shown) return showDetail(shown, null)
    const card = today()
    return showDetail(card.concept, card.issue)
  }
  await menu()
}

await main()
Script.complete()
