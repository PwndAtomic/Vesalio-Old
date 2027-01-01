// Additional course terms, with original Dutch recall prompts. Parent specifies the
// bone for a surface landmark; a missing mesh or anchor uses the text prompt.
export const extraRows = `
@3
Extremitas acromialis|Afgeplat lateraal uiteinde van het sleutelbeen.|Clavicula
Extremitas sternalis|Dik mediaal uiteinde van het sleutelbeen.|Clavicula
Tuberculum conoideum|Uitsteeksel onder laterale clavicula voor de conoidband.|Clavicula
Angulus inferior (scapula)|Onderste hoek van het schouderblad.|Scapula
Angulus superior (scapula)|Bovenste mediale hoek van het schouderblad.|Scapula
Angulus lateralis (scapula)|Verdikte laterale hoek waar de gewrichtskom ligt.|Scapula
Margo medialis (scapula)|Rand van het schouderblad dicht bij de wervelkolom.|Scapula
Margo lateralis (scapula)|Rand van het schouderblad richting oksel.|Scapula
Margo superior (scapula)|Bovenrand van het schouderblad.|Scapula
Fossa subscapularis|Grote groeve aan de ribzijde van de scapula.|Scapula
Fossa infraspinata|Dorsale groeve onder de schouderbladspina.|Scapula
Fossa supraspinata|Dorsale groeve boven de schouderbladspina.|Scapula
Spina scapulae|Dorsale benige kam die doorloopt in het schouderdak.|Scapula
Acromion|Lateraal schouderdak boven het caput humeri.|Scapula
Processus coracoideus|Haakvormig uitsteeksel vóór de schouderkom.|Scapula
Cavitas glenoidalis|Ondiepe gewrichtskom voor de humeruskop.|Scapula
Facies articularis clavicularis|Gewrichtsvlak op het acromion voor de clavicula.|Scapula
Tuberculum supraglenoidale|Knobbeltje boven de schouderkom voor de lange bicepskop.|Scapula
Tuberculum infraglenoidale|Knobbeltje onder de schouderkom voor de lange tricepskop.|Scapula
Caput humeri|Proximale bol van het bovenarmbot.|Humerus
Collum anatomicum|Hals direct rondom het gewrichtsoppervlak van de humerus.|Humerus
Collum chirurgicum|Versmalde overgang onder beide humerustuberkels.|Humerus
Corpus humeri|Schacht van het bovenarmbeen.|Humerus
Condylus humeri|Distale articulerende verbreding van de humerus.|Humerus
Tuberculum minus|Kleine ventrale knobbel voor de subscapularis.|Humerus
Tuberculum majus|Grote laterale knobbel voor drie cuffspieren.|Humerus
Sulcus intertubercularis|Groeve voor de lange bicepspees.|Humerus
Tuberositas deltoidea|Ruwe aanhechting van de deltaspier op de humerusschacht.|Humerus
Capitulum humeri|Rond lateraal gewrichtsvlak voor radiuskop.|Humerus
Trochlea humeri|Katrolvormig gewrichtsvlak voor de ulna.|Humerus
Epicondylus medialis (humerus)|Mediale knobbel boven het ellebooggewricht, origo flexoren.|Humerus
Epicondylus lateralis (humerus)|Laterale knobbel boven ellebooggewricht, origo extensoren.|Humerus
Fossa olecrani|Dorsale uitholling voor de ulna bij extensie.|Humerus
Caput radii|Proximale schijfvormige radiuskop.|Radius
Collum radii|Nauwe hals direct onder de radiuskop.|Radius
Tuberositas radii|Ruwe aanhechting van de bicepspees.|Radius
Margo interosseus (radius)|Scherpe radiusrand voor het tussenbeenvlies.|Radius
Processus styloideus radii|Spits distaal uitsteeksel aan de duimzijde.|Radius
Tuberculum dorsale radii|Dorsale radiusknobbel waar de lange duimstrekpees omheen loopt.|Radius
Facies articularis carpalis|Distaal radiusgewrichtsvlak voor de handwortel.|Radius
Olecranon|Proximale ulna-uitsteeksel dat de elleboogpunt vormt.|Ulna
Incisura trochlearis|Halvemaanvormige uitsparing voor de humeruskatrol.|Ulna
Incisura radialis|Laterale uitsparing van de ulna voor de radiuskop.|Ulna
Processus coronoideus (ulna)|Ventrale punt van de trochleaire uitsparing.|Ulna
Tuberositas ulnae|Ruwe zone onder de processus coronoideus voor brachialis.|Ulna
Margo interosseus (ulna)|Scherpe ulnarand voor het tussenbeenvlies.|Ulna
Caput ulnae|Distaal ronde uiteinde van de ulna.|Ulna
Processus styloideus ulnae|Spits distaal ulna-uitsteeksel.|Ulna
Os triquetrum|Driehoekig bot in de proximale ulnaire carpale rij.
Os capitatum|Grootste handwortelbot centraal in de distale rij.
Os trapezoideum|Distaal handwortelbot onder de wijsvinger.
Metacarpus|Vijf middenhandsbeenderen tussen handwortel en vingers.
Phalanx proximalis (manus)|Vingerkootje direct voorbij het MCP.
Phalanx media (manus)|Middelste vingerkootje, afwezig bij de duim.
Phalanx distalis (manus)|Eindkootje dat de nagel draagt.
Articulatio sternoclavicularis|Gewricht tussen manubrium sterni en clavicula.
Articulatio acromioclavicularis|Gewricht tussen het acromion en het laterale sleutelbeen.
Articulatio humeri|Kogelgewricht tussen humeruskop en cavitas glenoidalis.
Articulatio scapulothoracica|Functionele glijverbinding van scapula over thoraxwand.
Ligamentum costoclaviculare|Verbindt eerste rib met clavicula.
Ligamentum sternoclaviculare anterius|Versterkt het SC-gewricht ventraal.
Discus articularis (SC)|Kraakbeenschijf die het SC-gewricht verdeelt.
Ligamentum coracoacromiale|Band tussen coracoïd en acromion vormt schouderdak.
Ligamentum acromioclaviculare|Band die het AC-kapsel verstevigt.
Ligamentum trapezoideum|Laterale component van de coracoclaviculaire band.
Ligamentum conoideum|Mediale component van de coracoclaviculaire band.
Ligamentum coracoclaviculare|Verbinding coracoïd met clavicula, voorkomt verticale scheiding.
Labrum glenoidale|Vezelkraakbeenrand die de schouderkom verdiept.
Ligamentum glenohumerale superius|Bovenste ventrale kapselversterking van de schouder.
Ligamentum glenohumerale medium|Middelste ventrale kapselversterking van de schouder.
Ligamentum glenohumerale inferius|Onderste kapselband, belangrijk bij abductie.
Ligamentum coracohumerale|Band van coracoïd naar humerus die het bovenkapsel versterkt.
Articulatio cubiti|Samengesteld gewricht van humerus, radius en ulna.
Articulatio humeroulnaris|Scharnier tussen trochlea en incisura trochlearis.
Articulatio humeroradialis|Verbinding capitulum met radiuskop.
Articulatio radioulnaris proximalis|Draaigewricht bij radiuskop.
Articulatio radioulnaris distalis|Draaigewricht tussen distale radius en ulna.
Ligamentum collaterale ulnare|Mediale elleboogband tegen valgusstress.
Ligamentum collaterale radiale|Laterale elleboogband tegen varusstress.
Ligamentum anulare radii|Ringband houdt radiuskop tegen ulna.
Ligamentum radioulnare palmare|Ventrale band van het distale radioulnaire gewricht.
Ligamentum radioulnare dorsale|Dorsale band van het distale radioulnaire gewricht.
Membrana interossea antebrachii|Vezelig vlies tussen radius en ulna.
Articulatio radiocarpalis|Proximaal polsgewricht tussen radius en carpale rij.
Retinaculum flexorum (manus)|Vezelig dak van de carpale tunnel.
Canalis carpi|Tunnel voor medianus en negen buigpezen.
Articulatio carpometacarpalis pollicis|Zadelgewricht aan basis duim voor oppositie.
Articulatio metacarpophalangealis|Gewricht tussen middenhandsbeen en proximale falanx.
Articulatio interphalangealis proximalis|Gewricht tussen proximale en middelste vingerfalanx.
Articulatio interphalangealis distalis|Gewricht tussen middelste en distale vingerfalanx.
Ligamentum radiocarpale palmare|Ventrale versterking tussen radius en carpale botten.
Ligamentum radiocarpale dorsale|Dorsale versterking tussen radius en handwortel.
Ligamentum collaterale carpi radiale|Laterale polsband van radius richting scaphoideum.
Ligamentum collaterale carpi ulnare|Mediale polsband van ulna naar handwortel.
Ligamentum collaterale digiti|Laterale of mediale band van een vingergewricht.
Lamina palmaris|Ventrale vezelkraakbenige plaat die hyperextensie van vingergewricht remt.
Retinaculum extensorum (manus)|Peesband aan dorsale pols voor extensorpezen.
Cingulum membri superioris|Benige gordel die het vrije bovenste lidmaat met de romp verbindt.
Carpus|Acht korte botten tussen onderarm en middenhand.
Epiphysis proximalis humeri|Proximale verbreding van humerus met gewrichtskop en beide tuberkels.|Humerus
Diaphysis humeri|Lange middenschacht van het bovenarmbeen.|Humerus
Epiphysis distalis humeri|Uiteinde van de humerus bij het ellebooggewricht.|Humerus
Capsula articularis (schouder)|Omhulling van de verbinding tussen humerus en scapula.
Capsula articularis (elleboog)|Gemeenschappelijk gewrichtskapsel rond de drie elleboogverbindingen.
Spatium subacromiale|Functionele ruimte tussen schouderdak en humeruskop.
Articulatio carpometacarpalis II–V|Verbindingen tussen de distale carpale rij en de middenhandsbotten behalve de duim.
Articulatio interphalangealis pollicis|Enige IP-gewricht van de duim.
Articulatio mediocarpalis|Verbinding tussen de twee rijen handwortelbeenderen.
Ligamentum sternoclaviculare posterius|Dorsale kapselversterking van het SC-gewricht.
Ligamentum interclaviculare|Band over het jugulum die beide clavicula-uiteinden verbindt.
Bursa subacromialis|Glijzak onder het schouderdak die wrijving van cuffpezen beperkt.
Ligamentum transversum humeri|Overbrugt de groeve van de lange bicepspees.
Sulcus nervi radialis|Dorsale humerusgroeve waarin de radiale zenuw verloopt.|Humerus
Sulcus nervi ulnaris|Groeve achter de mediale epicondyl voor de ulnaire zenuw.|Humerus
Fossa coronoidea|Ventrale uitholling boven de trochlea waarin het coronoïde uitsteeksel past bij flexie.|Humerus
Fossa radialis|Ventrale uitholling boven het capitulum voor de radiuskop.|Humerus
Incisura ulnaris radii|Gewrichtsinkeping aan het distale mediale radiusuiteinde.|Radius
Hamulus ossis hamati|Palmaire haak van het hamatum.|Os hamatum
Tuberculum ossis scaphoidei|Palmair uitsteeksel van het scaphoideum.|Os scaphoideum
Tuberculum ossis trapezii|Palmair uitsteeksel van het trapezium.|Os trapezium
Nervus medianus|Zenuw die met negen buigpezen onder het flexorenretinaculum passeert.
Tendo musculi flexoris pollicis longi|Enige duimflexorpees in de carpale tunnel.
Tendines musculi flexoris digitorum superficialis|Vier oppervlakkige vingerbuigpezen in de carpale tunnel.
Tendines musculi flexoris digitorum profundi|Vier diepe vingerbuigpezen in de carpale tunnel.
Elevatie (scapula)|Schoudergordel omhoog bewegen in het frontale vlak rond een sagittale as.
Depressie (scapula)|Schoudergordel caudaal bewegen in het frontale vlak rond een sagittale as.
Protractie (scapula)|Schouderblad naar voren langs de thorax bewegen in het transversale vlak.
Retractie (scapula)|Schouderblad naar de wervelkolom bewegen.
Opwaartse rotatie (scapula)|Schouderblad draait zodat de cavitas glenoidalis craniaalwaarts wijst.
Neerwaartse rotatie (scapula)|Schouderblad draait zodat de cavitas glenoidalis caudaalwaarts wijst.
Anteversie (schouder)|Bovenarm voorwaarts heffen in het sagittale vlak rond een transversale as.
Retroversie (schouder)|Bovenarm achterwaarts bewegen in het sagittale vlak.
Abductie (schouder)|Bovenarm zijwaarts van de romp bewegen rond een sagittale as.
Adductie (schouder)|Bovenarm terug naar de romp bewegen in het frontale vlak.
Endorotatie (schouder)|Humerus om zijn lengteas naar binnen draaien.
Exorotatie (schouder)|Humerus om zijn lengteas naar buiten draaien.
Flexie (elleboog)|Hoek tussen bovenarm en onderarm verkleinen in het sagittale vlak.
Extensie (elleboog)|Hoek tussen bovenarm en onderarm vergroten.
Pronatie (onderarm)|Radius kruist de ulna bij rotatie rond de lengteas.
Supinatie (onderarm)|Onderarm draait zodat radius en ulna evenwijdig liggen.
Palmairflexie (pols)|Hand naar palmair buigen rond een transversale as.
Dorsiflexie (pols)|Hand naar handrugzijde bewegen.
Radiale deviatie|Hand aan de pols richting duimzijde bewegen.
Ulnaire deviatie|Hand aan de pols richting pinkzijde bewegen.
Oppositie (duim)|Duimpulp naar een andere vingertop brengen.
Flexie (duim)|Duim over de handpalm bewegen in het frontale vlak.
Abductie (duim)|Duim uit het vlak van de handpalm bewegen.
Flexie (vingers)|Vingers buigen bij MCP- en IP-gewrichten.
Extensie (vingers)|Vingers strekken bij MCP- en IP-gewrichten.
Abductie (vingers)|Vingers spreiden ten opzichte van de middelvinger.
Adductie (vingers)|Vingers weer naar de middelvinger brengen.
@4
Musculus trapezius|Trekt scapula op, terug of omlaag afhankelijk van het vezeldeel.
Musculus sternocleidomastoideus|Kantelt het hoofd ipsilateraal en draait contralateraal.
Musculus omohyoideus|Van scapula naar tongbeen, trekt tongbeen omlaag.
Musculus serratus anterior|Fixeert scapula tegen thorax en protraheert.
Musculus subclavius|Kleine spier van eerste rib naar clavicula.
Musculus pectoralis minor|Van ribben 3–5 naar processus coracoideus.
Musculus levator scapulae|Heft de mediale bovenhoek van scapula.
Musculus rhomboideus minor|Bovenste ruitvormige spier die scapula naar mediaal trekt.
Musculus rhomboideus major|Grote ruitvormige spier onder minor.
Musculus deltoideus|Omhult schouder en abduceert bovenarm.
Pars clavicularis musculi deltoidei|Voorste deltaspiervezels voor anteversie.
Pars spinalis scapularis musculi deltoidei|Achterste deltaspiervezels voor retroversie.
Musculus latissimus dorsi|Brede rugspier voor retroversie, adductie, endorotatie.
Musculus teres major|Loopt van onderste scapula naar humerus, endorotator.
Musculus pectoralis major|Grote borstspier voor adductie en endorotatie.
Musculus biceps brachii|Tweekoppige elleboogbuiger en krachtige supinator.
Caput longum musculi bicipitis brachii|Bicepskop met pees vanaf tuberculum supraglenoidale.
Caput breve musculi bicipitis brachii|Bicepskop vanaf processus coracoideus.
Musculus triceps brachii|Driekoppige bovenarmstrekker naar olecranon.
Caput longum musculi tricipitis brachii|Tricepskop die ook schouder overspant.
Caput mediale musculi tricipitis brachii|Diepe mediale kop van de elleboogstrekker.
Caput laterale musculi tricipitis brachii|Laterale oppervlakkige kop van de elleboogstrekker.
Musculus brachioradialis|Buigt elleboog vooral bij neutrale onderarmstand.
Musculus pronator teres|Oppervlakkige pronator vanaf mediale epicondyl.
Musculus flexor digitorum superficialis|Buigt PIP II–V via gespleten pezen.
Musculus flexor carpi radialis|Palmaire polsflexie en radiale deviatie.
Musculus flexor carpi ulnaris|Palmaire polsflexie en ulnaire deviatie via n. ulnaris.
Musculus palmaris longus|Spant palmaire aponeurose.
Musculus flexor digitorum profundus|Buigt distale vingerkootjes II–V.
Musculus flexor pollicis longus|Buigt eindkootje van de duim.
Musculus pronator quadratus|Vierkante diepe pronator tussen distale ulna en radius.
Musculus extensor carpi radialis longus|Radiale polsstrekker met insertie op metacarpaal II.
Musculus extensor carpi radialis brevis|Radiale polsstrekker met insertie op metacarpaal III.
Musculus extensor digitorum|Gemeenschappelijke strekker van vingers II–V.
Musculus extensor digiti minimi|Afzonderlijke strekker van de pink.
Musculus extensor carpi ulnaris|Strekt pols en trekt ulnair.
Musculus supinator|Diepe spier die radius rond ulna draait.
Musculus abductor pollicis longus|Abduceert duim vanuit onderarm, eerste peeskoker.
Musculus extensor pollicis brevis|Strekt MCP van duim, eerste peeskoker.
Musculus extensor pollicis longus|Strekt IP van duim.
Musculus extensor indicis|Afzonderlijke strekker van wijsvinger.
Musculus abductor pollicis brevis|Brengt duim uit de handpalm.
Musculus adductor pollicis|Trekt duim naar wijsvinger, n. ulnaris.
Musculus flexor pollicis brevis|Buigt duim bij MCP.
Musculus opponens pollicis|Draait eerste middenhandsbeen voor oppositie.
Musculus abductor digiti minimi (manus)|Brengt pink van de overige vingers af.
Musculus flexor digiti minimi brevis (manus)|Buigt pink bij MCP.
Musculus opponens digiti minimi (manus)|Draait vijfde middenhandsbeen naar duim.
Musculi lumbricales (manus)|Buigen MCP en strekken IP, afkomstig uit diepe flexorpezen.
Musculi interossei dorsales (manus)|Vier handspieren voor spreiden rond vinger III.
Musculi interossei palmares|Drie handspieren voor sluiten naar vinger III.
Aponeurosis palmaris|Vezelige plaat die de handpalm beschermt.
Rotator cuff|Vier pezen rond de humeruskop die de schouder centreren.
Pars descendens musculi trapezii|Craniale vezels die de schoudergordel heffen en opwaarts roteren.
Pars transversa musculi trapezii|Horizontale middelste vezels die de scapula terugtrekken.
Pars ascendens musculi trapezii|Onderste vezels die de scapula depressie en opwaartse rotatie geven.
Pars clavicularis musculi pectoralis majoris|Bovenste borstspiervezels vanaf clavicula voor flexie in het schoudergewricht.
Pars sternocostalis musculi pectoralis majoris|Borstspiergedeelte vanaf sternum en ribben voor adductie en endorotatie.
Pars abdominalis musculi pectoralis majoris|Onderste vezels van de grote borstspier vanaf de voorste buikwand.
Thenar|Spiermassa bij de basis van de duim.
Hypothenar|Spiermassa aan de pinkzijde van de handpalm.
Musculi lumbricales I–II (manus)|Eerste twee wormvormige handspieren worden door de medianus geïnnerveerd.
Musculi lumbricales III–IV (manus)|Twee ulnaire wormvormige handspieren, geïnnerveerd door de ulnaris.
Musculus palmaris brevis|Dun huidspiertje in de ulnaire handpalm.
Caput humerale musculi pronatoris teretis|Oppervlakkige pronatorkop vanaf de mediale epicondyl.
Caput ulnare musculi pronatoris teretis|Diepe pronatorkop vanaf de processus coronoideus.
Caput humerale musculi flexoris carpi ulnaris|Kop van de ulnaire polsbuiger vanaf mediale humerusepicondyl.
Caput ulnare musculi flexoris carpi ulnaris|Kop van de ulnaire polsbuiger vanaf olecranon en ulna.
Retinaculum flexorum (manus)|Dwarslopende peesband over de carpale tunnel.
Retinaculum extensorum (manus)|Dorsale peesband die extensorpezen bij de pols fixeert.
Eerste dorsale peeskoker|Bevat abductor pollicis longus en extensor pollicis brevis.
Nervus accessorius|Motorische zenuw van trapezius en sternocleidomastoideus.
Nervus dorsalis scapulae|Zenuw voor de ruitvormige spieren en vaak levator scapulae.
Nervus thoracicus longus|Zenuw voor serratus anterior.
Nervus suprascapularis|Zenuw van supra- en infraspinatus.
Nervus axillaris|Zenuw voor deltoideus en teres minor.
Nervus subscapularis|Zenuwtakken naar subscapularis, onderste tak ook naar teres major.
Nervus thoracodorsalis|Zenuw naar latissimus dorsi.
Nervus pectoralis medialis|Mediale borstzenuw naar beide pectoralisspieren.
Nervus pectoralis lateralis|Laterale borstzenuw naar vooral pectoralis major.
Nervus musculocutaneus|Zenuw voor coracobrachialis, biceps en brachialis.
Nervus radialis|Zenuw voor de strekspieren van bovenarm en onderarm.
Nervus medianus|Zenuw voor de meeste buigspieren in de onderarm en een deel van de duimspieren.
Nervus ulnaris|Zenuw voor de meeste intrinsieke handspieren en flexor carpi ulnaris.
Crista tuberculi majoris|Benige lip van de intertuberculaire groeve waar pectoralis major aanhecht.|Humerus
Crista tuberculi minoris|Mediale lip van de intertuberculaire groeve waar teres major aanhecht.|Humerus
Lacertus fibrosus|Aponeurotische uitbreiding van de bicepspees naar de onderarmfascie.
Vaginae tendinum carpales dorsales|Peeskokers onder het extensorenretinaculum aan de pols.
Tabatière anatomique|Dorsoradiale polskuil tussen lange en korte duimstrekpees en lange duimabductor.
Arteria radialis|Slagader in de bodem van de anatomische snuifdoos.
@5
Neuron|Cel die elektrische en chemische signalen doorgeeft.
Dendriet|Uitloper die signalen naar het soma ontvangt.
Axon|Uitloper die actiepotentialen van het cellichaam weg geleidt.
Soma|Cellichaam van het neuron.
Synaps|Plaats waar een neuron een signaal doorgeeft aan een volgende cel.
Myeline|Isolerende laag rond axonen voor snellere geleiding.
Knoop van Ranvier|Onderbreking van myeline waar het actiepotentiaal wordt vernieuwd.
Schwanncel|Vormt myeline in het perifere zenuwstelsel.
Oligodendrocyt|Vormt centraal myeline rond meerdere axonsegmenten.
Astrocyt|Ondersteunende gliacel in het CZS.
Microglia|Immuuncellen binnen het CZS.
Ependymcel|Bekleedt de ventrikels en het centrale kanaal.
Endoneurium|Bindweefsel rondom één perifere zenuwvezel.
Perineurium|Bindweefselschede rondom een zenuwfascikel.
Epineurium|Buitenste bindweefsel rond een perifere zenuw.
Medulla spinalis|Ruggenmerg in het wervelkanaal.
Cauda equina|Bundel afdalende zenuwwortels onder het ruggenmerguiteinde.
Conus medullaris|Taps uiteinde van het ruggenmerg.
Canalis centralis|Klein liquorhoudend kanaal in het ruggenmerg.
Fissura mediana anterior|Diepe groef midden op de voorzijde van het ruggenmerg.
Substantia grisea|Bevat vooral cellichamen en synapsen, vlindervormig in ruggenmerg.
Substantia alba|Bevat vooral axonbanen rondom ruggenmerggrijze stof.
Cornu anterius|Ventrale grijze hoorn met somatische motorneuronen.
Cornu posterius|Dorsale grijze hoorn voor sensibele verwerking.
Cornu laterale|Laterale grijze hoorn met autonome neuronen, vooral T1–L2.
Ganglion spinale|Bevat cellichamen van pseudo-unipolaire sensibele neuronen.
Radix posterior nervi spinalis|Gevoelswortel die naar het ruggenmerg voert.
Radix anterior nervi spinalis|Motorische wortel die het ruggenmerg verlaat.
Fila radicularia radicis anterioris|Kleine wortelvezels die de voorwortel vormen.
Fila radicularia radicis posterioris|Kleine wortelvezels die de achterwortel vormen.
Nervus spinalis|Gemengde zenuw na vereniging van voor- en achterwortel.
Ramus dorsalis|Gemengde tak die diepe rugspieren en rughuid verzorgt.
Ramus ventralis|Gemengde tak die ventrolaterale romp en ledematen verzorgt.
Ramus communicans albus|Voert gemyeliniseerde preganglionaire sympathische vezels naar grensstreng.
Ramus communicans griseus|Voert postganglionaire sympathische vezels terug naar spinale zenuw.
Truncus sympathicus|Paravertebrale keten van sympathische ganglia.
Dermatoom|Huidgebied dat overwegend bij één ruggenmergsegment hoort.
Myotoom|Spieren of bewegingen die overwegend bij één segment horen.
Spierspoel|Receptor die spierlengte en rek registreert.
Systema nervosum centrale|Hersenen en ruggenmerg vormen samen dit deel.
Systema nervosum periphericum|Alle zenuwen en ganglia buiten het centrale zenuwstelsel.
Neuron pseudounipolare|Sensibele zenuwcel met één uitloper die splitst in perifere en centrale tak.
Neuron multipolare|Zenuwcel met één axon en meerdere dendrieten, typisch bij motorneuronen.
Neuron motoricum|Zenuwcel waarvan de impuls een spier kan aansturen.
Neuron sensorium|Zenuwcel die informatie van receptoren naar het CZS doorgeeft.
Afferente zenuwbaan|Verbinding die sensibele signalen naar het centrale zenuwstelsel brengt.
Efferente zenuwbaan|Verbinding die signalen van het centrale zenuwstelsel naar effectoren brengt.
Somatisch zenuwstelsel|Zenuwstelsel voor bewuste sensibiliteit en skeletmotoriek.
Autonoom zenuwstelsel|Zenuwstelsel voor onbewuste regulatie van organen.
Sympathisch zenuwstelsel|Autonome tak die het lichaam voorbereidt op verhoogde activiteit.
Parasympathisch zenuwstelsel|Autonome tak die onder meer rust en vertering ondersteunt.
Fasciculus nervi|Bundel zenuwvezels omgeven door perineurium.
Sulcus medianus posterior|Dorsale middengroeve van het ruggenmerg.
Commissura grisea|Verbindt de twee helften van de grijze stof rond het centrale kanaal.
Funiculus anterior|Ventrale witte-stofstreng van een ruggenmergsegment.
Funiculus lateralis|Laterale witte-stofstreng tussen dorsale en ventrale wortelgebieden.
Funiculus posterior|Dorsale witte-stofstreng naast de achterste middengroeve.
Ganglion sympathicum|Autonoom ganglion van de sympathische grensstreng.
Plexus cervicalis|Zenuwvlecht van de bovenste cervicale ventrale rami.
Plexus brachialis|Zenuwvlecht voor schoudergordel en bovenste lidmaat.
Plexus lumbalis|Zenuwvlecht van lumbale ventrale rami.
Plexus sacralis|Zenuwvlecht in het bekken voor bil en onderste lidmaat.
Reflexboog|Route van receptor via afferente zenuw en ruggenmerg naar effector.
Monosynaptische reflex|Reflex met één synaps tussen sensibel en motorisch neuron.
Polysynaptische reflex|Reflex met minstens één interneuron tussen aanvoer en motorische uitvoer.
Motorische eindplaat|Synaps waarmee een motoraxon de skeletspier activeert.
Golgi-peesorgaan|Receptor die in pezen spierspanning waarneemt.
Reflexus bicipitalis|Peesreflex van biceps, vooral C5–C6.
Reflexus tricipitalis|Peesreflex van triceps, vooral C7.
Reflexus patellaris|Kniepeesreflex via n. femoralis, vooral L3–L4.
Reflexus achilleus|Reflex van de achillespees via n. tibialis, vooral S1.
Neurapraxie|Tijdelijke geleidingsstoornis waarbij de axoncontinuïteit behouden blijft.
Axonotmesis|Letsel waarbij axonen onderbroken zijn maar bindweefselbanen deels intact kunnen blijven.
Neurotmesis|Volledige zenuwonderbreking met ernstige schade aan de omgevende structuren.
Acetylcholine|Neurotransmitter aan de motorische eindplaat en bij autonome ganglia.
Noradrenaline|Gebruikelijke neurotransmitter van de meeste postganglionaire sympathische vezels.
Encephalon|Alle hersendelen binnen de schedel.
Cerebellum|Kleine hersenen, onder meer voor coördinatie van beweging.
Telencephalon|Embryonaal hersendeel waaruit de grote hersenhemisferen ontstaan.
Diencephalon|Tussenhersenen, onder meer thalamus en hypothalamus.
Mesencephalon|Middenhersenen tussen diencephalon en pons.
Insula|Hersenschors diep in de laterale groeve.
Bulbus olfactorius|Voorste reukstructuur boven de lamina cribrosa.
Hypophysis|Endocriene klier onder de hypothalamus.
Corpus mamillare|Kleine hypothalamische structuur betrokken bij geheugen.
Chorda dorsalis|Embryonale middellijnstructuur die neurale ontwikkeling beïnvloedt.
Neurale plaat|Verdikking van het ectoderm waaruit het centrale zenuwstelsel ontstaat.
Neurale groeve|Middellijninkeping van de neurale plaat voorafgaand aan sluiting.
Neurale lijst|Embryonale celgroep die onder meer perifere ganglia vormt.
Neurale buis|Gesloten embryonale buis waaruit hersenen en ruggenmerg ontstaan.
Dakplaat|Dorsale middellijnzone van de zich ontwikkelende neurale buis.
Vleugelplaat (alar plate)|Dorsale embryonale zone waaruit sensibele ruggenmergregio's ontstaan.
Grondplaat (basal plate)|Ventrale embryonale zone waaruit motorische ruggenmergregio's ontstaan.
Bodemplaat|Ventrale middellijnzone van de embryonale neurale buis.
Neuron bipolare|Zenuwcel met twee afzonderlijke uitlopers.
Piramidecel|Multipolaire neuron met driehoekig soma, kenmerkend voor bepaalde corticale lagen.
Purkinjecel|Grote cerebellaire neuron met een zeer vertakte dendritische boom.
Satellietcel|Gliale cel die neuroncellichamen omsluit in perifere ganglia.
Axonheuvel|Overgang van het soma naar het axon.
Axoninitiaalsegment|Eerste deel van het axon waar meestal actiepotentialen starten.
Nissl-substantie|Ruw endoplasmatisch reticulum in het neuroncellichaam en dendrieten.
Neurofilament|Cytoskeletelement dat de stevigheid van neuronen ondersteunt.
Microtubulus|Cytoskeletbuis voor structuur en axonaal transport.
Presynaptisch membraan|Membraan van de signaalafgevende zijde van een synaps.
Postsynaptisch membraan|Membraan van de ontvangende zijde van een synaps.
Synaptische spleet|Smalle extracellulaire ruimte tussen de twee synaptische membranen.
Synaptisch vesikel|Blaasje dat neurotransmitter bevat vóór vrijstelling.
Axosomatische synaps|Synaps waarbij een axon eindigt op een ander cellichaam.
Axodendritische synaps|Synaps waarbij een axon contact maakt met een dendriet.
Axoaxonale synaps|Synaps waarbij een axon contact maakt met een ander axon.
Interneuron|Neuron dat signalen binnen een lokaal circuit doorgeeft.
Alfa-motorneuron|Motorische zenuwcel die extrafusale skeletspiervezels aanstuurt.
Tractus corticospinalis|Dalende baan voor vooral willekeurige motoriek.
Decussatio pyramidum|Kruising van het grootste deel van de corticospinale vezels in het verlengde merg.
Cortex motorius|Hersenschors die motorische commando's genereert.
Cortex somatosensorius|Hersenschors waar somatische sensibiliteit wordt verwerkt.
Foramen intervertebrale|Opening tussen opeenvolgende wervels waar een spinale zenuw uittreedt.
Ramus meningeus nervi spinalis|Terugkerende tak van de spinale zenuw naar structuren in het wervelkanaal.
Ramus medialis rami dorsalis|Mediale vertakking van de dorsale spinale zenuwtak.
Ramus lateralis rami dorsalis|Laterale vertakking van de dorsale spinale zenuwtak.
Ramus cutaneus lateralis|Laterale huidtak van een typische thoracale ventrale ramus.
Ramus cutaneus anterior|Voorste huidtak van een typische intercostale zenuw.
Nervi splanchnici|Viscerale zenuwen die autonome en viscerosensibele vezels geleiden.
Ganglion cervicale superius|Hoogste cervicale ganglion van de sympathische grensstreng.
Ganglion cervicale medium|Middelste cervicale sympathische ganglion.
Ganglion cervicothoracicum|Stervormig ganglion bij de overgang van hals naar thorax.
Ganglion coeliacum|Prevertebraal sympathisch ganglion bij de truncus coeliacus.
Ganglion mesentericum superius|Prevertebraal ganglion nabij de arteria mesenterica superior.
Ganglion mesentericum inferius|Prevertebraal ganglion nabij de arteria mesenterica inferior.
Nervus splanchnicus major|Grote thoracale ingewandszenuw met preganglionaire sympathische vezels.
Nervi splanchnici pelvini|Parasympathische vezels uit S2–S4 naar bekkenorganen.
Plexus hypogastricus|Autonome zenuwvlecht voor onder meer de bekkenorganen.
Preganglionair neuron|Autonome neuronen die in het centrale zenuwstelsel beginnen en in een ganglion schakelen.
Postganglionair neuron|Autonome neuronen die vanuit een ganglion naar het doelorgaan lopen.
Bloed-hersenbarrière|Scheiding van bloed en hersenmilieu, vooral door endotheliale tight junctions.
Incisura scapulae|Inkeping aan de bovenrand van de scapula voor de suprascapulaire zenuw.|Scapula
Foramen axillare laterale|Vierzijdige okseldoorgang voor de axillaire zenuw.
Canalis ulnaris|Guyon-kanaal aan de palmaire ulnaire zijde van de pols.
Canalis adductorius|Doorgang in de mediale dij voor vaten en onder meer n. saphenus.
@6
Musculus iliocostalis|Meest laterale kolom van de erector spinae.
Musculus longissimus|Middelste longitudinale kolom van de erector spinae.
Musculus spinalis|Mediale kolom dicht bij de processus spinosi.
Musculus splenius capitis|Dorsale nekspier voor extensie en ipsilaterale rotatie.
Musculus splenius cervicis|Dorsale spier tussen thoracale en cervicale wervels.
Musculi intertransversarii|Kleine spieren tussen dwarsuitsteeksels.
Musculi levatores costarum|Kleine spieren die ribben kunnen heffen.
Musculi interspinales|Kleine spieren tussen doornuitsteeksels.
Musculi rotatores|Diepe transversospinale spieren over één of twee segmenten.
Musculus multifidus|Diepe rugspier die meerdere wervelsegmenten overspant.
Musculus semispinalis|Transversospinale spier die over meerdere segmenten loopt.
Musculus rectus capitis posterior major|Van axis naar occiput, extensie en ipsilaterale rotatie.
Musculus rectus capitis posterior minor|Van achterste atlasboog naar occiput.
Musculus obliquus inferior capitis|Verbindt axisdoorn met atlasdwarsuitsteeksel.
Musculus obliquus superior capitis|Van atlasdwarsuitsteeksel naar achterhoofdsbeen.
Musculus longus capitis|Diepe prevertebrale buiger van het hoofd.
Musculus longus colli|Diepe prevertebrale buiger van de nek.
Musculus rectus capitis anterior|Kleine ventrale spier tussen atlas en occiput.
Musculus rectus capitis lateralis|Kleine zijdelingse spier tussen atlas en occiput.
Musculus serratus posterior superior|Dunne bovenste secundaire rugspier naar ribben.
Musculus serratus posterior inferior|Dunne onderste secundaire rugspier naar lage ribben.
Fascia thoracolumbalis|Uitgebreide bindweefselplaat rondom diepe rugspieren.
Musculus pyramidalis|Kleine driehoekige spier die linea alba spant.
Musculus quadratus lumborum|Van bekkenkam naar twaalfde rib, lateroflexie romp.
Musculus psoas major|Lumbale spier naar trochanter minor, heupflexie.
Musculus iliacus|Vult fossa iliaca en helpt de heup buigen.
Vagina musculi recti abdominis|Peesbladige schede om rechte buikspier.
Linea arcuata|Ondergrens van achterste rectusschede.
Musculus scalenus anterior|Ventrale laterale nekspier naar rib I.
Musculus scalenus medius|Middelste laterale nekspier naar rib I.
Musculus scalenus posterior|Achterste laterale nekspier naar rib II.
Musculi intercostales interni|Binnenste tussenribspieren, interossale deel helpt expiratie.
Musculi subcostales|Diepe thoraxwandspieren die meer dan één ribruimte overspannen.
Musculus transversus thoracis|Spier aan binnenzijde van sternum en ribkraakbeen.
Hiatus aorticus|Opening achter het middenrif voor aorta.
Hiatus oesophageus|Opening in middenrif voor slokdarm.
Foramen venae cavae|Opening in centrum tendineum voor onderste holle ader.
Centrum tendineum|Centrale peesplaat van het diafragma.
Musculus levator ani|Belangrijkste spiergroep van de bekkenbodem.
Musculus puborectalis|Vormt lus rond anorectale overgang.
Musculus pubococcygeus|Bekkenbodemspier vanaf het pubis naar achter.
Musculus iliococcygeus|Lateraal deel van levator ani.
Musculus coccygeus|Achterste spier van het bekkenbodemdiafragma.
Musculus transversus perinei profundus|Diepe dwarse perineale spier.
Musculus transversus perinei superficialis|Oppervlakkige dwarse perineale spier.
Musculus sphincter urethrae externus|Dwarsgestreepte uitwendige sluitspier van urethra.
Musculus sphincter ani externus|Dwarsgestreepte uitwendige anale sluitspier.
Musculus bulbospongiosus|Perineale spier rond bulbus van zwellichaam.
Musculus ischiocavernosus|Perineale spier over de crus van het corpus cavernosum.
Aorta descendens|Dalende grote slagader door thorax en abdomen.
Truncus brachiocephalicus|Eerste grote tak van de aortaboog.
Arteria subclavia|Slagader onder de clavicula naar arm en thorax.
Arteria thoracica interna|Daalt naast sternum aan binnenzijde borstwand.
Truncus costocervicalis|Tak subclavia naar diepe hals en bovenste ribruimten.
Arteria intercostalis suprema|Geeft de eerste twee achterste intercostale arteriën.
Arteriae intercostales posteriores|Arteriën vanaf aorta naar achterste ribruimten.
Arteriae intercostales anteriores|Arteriën vanaf thoracica interna of musculophrenica naar voorste ribruimten.
Arteria epigastrica superior|Eindtak thoracica interna naar bovenste rectusschede.
Arteria epigastrica inferior|Tak iliaca externa naar onderste rectusschede.
Arteria musculophrenica|Eindtak thoracica interna langs ribboog.
Arteria thoracica superior|Kleine axillaire tak naar bovenste borstwand.
Arteria thoracoacromialis|Axillaire tak naar borst en schouderregio.
Arteria thoracica lateralis|Axillaire tak langs laterale borstwand.
Vena cava superior|Grote vene naar rechter atrium vanuit bovenlichaam.
Vena cava inferior|Grote vene naar rechter atrium vanuit onderlichaam.
Vena azygos|Rechtszijdige vene die achterste thoraxwand naar VCS draineert.
Vena thoracica interna|Vene langs sternum aan binnenzijde.
Vena epigastrica superior|Vene van de bovenste buikwand.
Vena musculophrenica|Vene langs ribboog.
Nodi lymphatici axillares|Lymfeklieren in oksel.
Nodi lymphatici cervicales|Lymfeklieren in hals.
Nodi lymphatici parasternales|Lymfeklieren naast sternum.
Nodi lymphatici inguinales|Lymfeklieren in lies.
Nervi intercostales|Ventrale thoracale zenuwtakken in ribruimten.
Musculus trapezius|Secundaire rugspier die hoofd en schoudergordel beïnvloedt.
Musculus latissimus dorsi|Grote oppervlakkige rugspier die de humerus adduceert en endoroteert.
Musculus rhomboideus major|Secundaire rugspier die de scapula naar mediaal trekt.
Musculus rhomboideus minor|Kleinere ruitspier boven de grote ruitspier.
Musculus levator scapulae|Spier van bovenste nekwervels naar bovenste scapularand.
Musculus erector spinae|Langgerekte intrinsieke rugspiergroep voor extensie en stabiliteit.
Tractus lateralis musculi erectoris spinae|Laterale groep autochtone rugmusculatuur voor onder meer ipsilaterale flexie en extensie.
Tractus medialis musculi erectoris spinae|Mediale groep autochtone rugspieren bij doornuitsteeksels.
Musculi levatores costarum breves|Korte ribheffers van een dwarsuitsteeksel naar de direct volgende rib.
Musculi levatores costarum longi|Langere ribheffers die een rib overspannen.
Musculi rotatores breves|Rugspieren van een dwarsuitsteeksel naar de volgende wervelboog.
Musculi rotatores longi|Diepe rugspieren die twee wervelsegmenten overbruggen.
Nervus suboccipitalis|Dorsale tak C1 naar kleine spieren diep in het achterhoofd.
Ramus dorsalis nervi spinalis|Achterste tak van spinale zenuw voor autochtone rugspieren en huid van de rug.
Ramus ventralis nervi spinalis|Voorste tak naar lichaamswand en ledematen.
Plexus cervicalis|Ventrale cervicale zenuwvlecht met takken naar prevertebrale musculatuur.
Linea semilunaris|Gebogen laterale grens van de rechte buikspier en diens schede.
Intersectiones tendineae|Peesstroken die de rechte buikspier in segmenten onderverdelen.
Diaphragma pelvis|Spierbodem gevormd door levator ani en coccygeus.
Diaphragma urogenitale|Cursusbenaming voor het diepe urogenitale steun- en sluitapparaat van het perineum.
Membrana perinei|Vezelige plaat in de urogenitale driehoek.
Musculus sphincter ani internus|Onwillekeurige gladde sluitspier van het anale kanaal.
Nervus pudendus|Zenuw voor perineale sensibiliteit en motoriek van onder meer de uitwendige sluitspieren.
Nervus phrenicus|Zenuw van C3–C5 die het diafragma motorisch aanstuurt.
Arcus aortae|Kromming van de aorta waaruit de grote hals- en armslagaders ontspringen.
Arteria iliaca communis|Eindtak abdominale aorta, splitst in interne en externe bekkenslagader.
Arteria iliaca externa|Loopt langs de bekkenrand en geeft de onderste epigastrische slagader af.
Venae intercostales posteriores|Draineren de dorsale tussenribruimten onder meer naar het azygossysteem.
Venae intercostales anteriores|Monden langs de voorste thoraxwand uit in de interne thoracale venen.
Vena epigastrica inferior|Voert bloed uit de onderste voorste buikwand af naar v. iliaca externa.
Ductus thoracicus|Grootste lymfevat dat lymfe terugvoert naar de veneuze hoek links.
Ductus lymphaticus dexter|Rechter lymfatische afvoer naar de rechter veneuze hoek.
Fascia transversalis|Bindweefsellaag aan de diepe zijde van de dwarse buikspier.
Peritoneum parietale|Sereus vlies tegen de binnenzijde van de buikwand.
Aponeurosis musculi obliqui externi abdominis|Peesplaat van de buitenste schuine buikspier.
Aponeurosis musculi obliqui interni abdominis|Peesplaat van de binnenste schuine buikspier.
Aponeurosis musculi transversi abdominis|Peesplaat van de dwarse buikspier richting rectusschede.
Lacuna vasorum|Ruimte onder de liesband voor femorale vaten.
Lacuna musculorum|Ruimte onder de liesband voor iliopsoas en femorale zenuw.
Nervus subcostalis|Ventrale ramus T12 die onder de twaalfde rib verloopt.
Processus xiphoideus|Caudale uitloper van het sternum.|Sternum
Manubrium sterni|Bovenste gedeelte van het borstbeen.|Sternum
Corpus sterni|Lange middendeel van het borstbeen.|Sternum
Cartilagines costales|Kraakbenige voortzettingen van ribben naar anterior.
Crus dextrum diaphragmatis|Rechter lumbale pijler van het middenrif.
Crus sinistrum diaphragmatis|Linker lumbale pijler van het middenrif.
Pars sternalis diaphragmatis|Kleine anterieure oorsprongszone van het middenrif.
Pars costalis diaphragmatis|Oorsprongsdeel van het middenrif langs de onderste ribben.
Pars lumbalis diaphragmatis|Achterste oorsprongsdeel van het middenrif vanaf de wervelkolom.
@7
Plexus brachialis|Zenuwvlecht van C5–T1 naar arm.
Truncus superior|Vereniging van C5 en C6 in armplexus.
Truncus medius|Voortzetting van C7 in armplexus.
Truncus inferior|Vereniging C8 en T1 in armplexus.
Divisiones anteriores|Voorste splitsingen van de trunci.
Divisiones posteriores|Achterste splitsingen van de trunci.
Fasciculus lateralis|Koord lateraal van a. axillaris, geeft musculocutaneus.
Fasciculus medialis|Koord mediaal van a. axillaris, geeft ulnaris.
Fasciculus posterior|Koord achter a. axillaris, geeft radialis en axillaris.
Nervus dorsalis scapulae|Innerveert rhomboidei en levator scapulae.
Nervus suprascapularis|Innerveert supra- en infraspinatus.
Nervus thoracicus longus|Innerveert serratus anterior.
Nervus subclavius|Innerveert kleine spier onder clavicula.
Nervus thoracodorsalis|Innerveert latissimus dorsi.
Nervus pectoralis medialis|Levert takken naar beide pectorale spieren.
Nervus pectoralis lateralis|Levert vooral takken naar pectoralis major.
Nervus subscapularis superior|Zijtak posterior koord naar subscapularis.
Nervus subscapularis inferior|Zijtak posterior koord naar subscapularis en teres major.
Ramus profundus nervi radialis|Motorische diepe eindtak radialis naar extensoren.
Ramus superficialis nervi radialis|Sensibele oppervlakkige eindtak radialis.
Arteria subclavia|Grote slagader die overgaat in axillaris bij eerste rib.
Arteria axillaris|Hoofdslagader door oksel.
Arteria brachialis|Hoofdslagader langs mediale bovenarm.
Arteria radialis|Slagader aan duimzijde van onderarm.
Arteria ulnaris|Slagader aan pinkzijde van onderarm.
Arcus palmaris superficialis|Oppervlakkige arteriële handpalmboog, vooral ulnair.
Arcus palmaris profundus|Diepe arteriële handpalmboog, vooral radiaal.
Vena subclavia|Voortzetting van axillaire vene onder clavicula.
Vena axillaris|Grote vene in oksel.
Venae brachiales|Diepe begeleidende venen langs brachialis.
Venae radiales|Diepe begeleidende venen langs radiale arterie.
Venae ulnares|Diepe begeleidende venen langs ulnaire arterie.
Vena cephalica|Oppervlakkige laterale armvene die door deltopectorale groeve loopt.
Vena basilica|Oppervlakkige mediale armvene die naar diepe vene overgaat.
Radix anterior nervi spinalis|Ventrale motorische wortel vóór de fusie tot een gemengde spinale zenuw.
Radix posterior nervi spinalis|Dorsale sensibele wortel met spinaal ganglion.
Ganglion spinale|Knoop in de dorsale wortel met sensibele cellichamen.
Ramus ventralis C5|Hoogste gebruikelijke ventrale wortel van de plexus brachialis.
Ramus ventralis C6|Ventrale wortel die met C5 de bovenste truncus vormt.
Ramus ventralis C7|Ventrale wortel die doorgaans de middelste truncus vormt.
Ramus ventralis C8|Ventrale wortel die met T1 de onderste truncus vormt.
Ramus ventralis T1|Laagste gebruikelijke ventrale wortel van de plexus brachialis.
Pars supraclavicularis plexus brachialis|Bovenclaviculaire deel met wortels en trunci.
Pars infraclavicularis plexus brachialis|Onderclaviculaire deel met fasciculi en terminale takken.
Hiatus scalenus|Ruimte tussen voorste en middelste scalenus waar de plexus en a. subclavia passeren.
Musculus pectoralis minor|Spier ventraal van een deel van het infraclaviculaire zenuwvlechtwerk.
Nervus cutaneus brachii medialis|Sensibele tak naar de mediale bovenarm.
Nervus cutaneus antebrachii medialis|Sensibele tak naar mediale onderarm.
Nervus cutaneus antebrachii lateralis|Sensibele voortzetting van de musculocutane zenuw.
Nervus interosseus anterior|Motorische medianustak naar diepe flexoren in de onderarm.
Nervus interosseus posterior|Motorische voortzetting van de diepe radialistak naar extensoren.
Sulcus nervi radialis|Groeve achter op de humerus waardoor de radiale zenuw loopt.|Humerus
Sulcus nervi ulnaris|Groeve achter de mediale epicondyl.|Humerus
Sulcus bicipitalis medialis|Mediale bovenarmgroeve met onder meer de a. brachialis en n. medianus.
Canalis carpi|Doorgang van medianus en buigpezen bij de pols.
Fossa cubitalis|Ventrale elleboogholte waarin onder meer de brachiale arterie en medianus verlopen.
Vena mediana cubiti|Oppervlakkige verbindingsvene tussen basilica en cephalica in de elleboogplooi.
Dermatoom (bovenste lidmaat)|Huidgebied verbonden met één ruggenmergsegment, anders dan het gebied van een perifere zenuw.
Myotoom (bovenste lidmaat)|Spierfunctie die vooral aan een bepaald ruggenmergsegment gekoppeld is.
Radix lateralis nervi mediani|Bijdrage van de laterale fasciculus aan de medianuszenuw.
Radix medialis nervi mediani|Bijdrage van de mediale fasciculus aan de medianuszenuw.
Ligamentum transversum scapulae superius|Overbrugt de scapulaire inkeping waar de suprascapulaire zenuw onderdoor loopt.
Spatium costoclaviculare|Ruimte tussen clavicula en eerste rib waar zenuwen en vaten passeren.
Arteria circumflexa humeri posterior|Arterie die vaak samen met n. axillaris door het laterale okselgat loopt.
Arteria profunda brachii|Diepe armslagader die de radiale zenuw begeleidt.
Arteria interossea communis|Korte tak van de ulnaire arterie naar de interosseale arteriën.
Arteria interossea anterior|Vaatbundel aan de voorzijde van het tussenbeenvlies van de onderarm.
Arteria interossea posterior|Arterie naar de dorsale onderarm.
@8
Os ilium|Bovenste brede component van het heupbeen.
Os ischii|Achter-onderste component van het heupbeen.
Os pubis|Voorste component van het heupbeen.
Crista iliaca|Bovenste rand van ilium.|Os coxae
Foramen obturatum|Grote opening tussen pubis en ischium.|Os coxae
Acetabulum|Heupkom voor femurkop.|Os coxae
Incisura ischiadica major|Grote dorsale inkeping boven spina ischiadica.|Os coxae
Incisura ischiadica minor|Kleine dorsale inkeping onder spina ischiadica.|Os coxae
Pecten ossis pubis|Kam aan bovenrand van pubis.|Os coxae
Facies glutea|Laterale aanhechtingsvlakte van ilium.|Os coxae
Fossa iliaca|Grote mediale uitholling van ilium.|Os coxae
Spina iliaca anterior superior|Voorste bovenste bekkenpunt, origo sartorius.|Os coxae
Spina iliaca anterior inferior|Voorste onderste bekkenpunt, origo rectus femoris.|Os coxae
Spina iliaca posterior superior|Achterste bovenste bekkenpunt.|Os coxae
Spina iliaca posterior inferior|Achterste onderste bekkenpunt.|Os coxae
Spina ischiadica|Spits tussen grote en kleine ischiadische inkeping.|Os coxae
Tuber ischiadicum|Zitbeenknobbel voor oorsprong hamstrings.|Os coxae
Tuberculum pubicum|Knobbel van pubis voor liesband.|Os coxae
Facies auricularis ossis ilii|Oorvormig gewrichtsvlak naar sacrum.|Os coxae
Facies symphysialis|Mediaal gewrichtsvlak naar tegenoverliggend pubis.|Os coxae
Linea terminalis|Benige grens tussen groot en klein bekken.
Os sacrum|Vergroeide sacrale wervels tussen beide heupbeenderen.
Caput femoris|Bol van femur die in acetabulum past.|Os femoris
Collum femoris|Hals tussen femurkop en schacht.|Os femoris
Corpus femoris|Schacht van het dijbeen.|Os femoris
Linea aspera|Ruwe dorsale kam op femurschacht.|Os femoris
Trochanter major|Groot lateraal uitsteeksel voor bilspieren.|Os femoris
Trochanter minor|Klein posteromediaal uitsteeksel voor iliopsoas.|Os femoris
Linea intertrochanterica|Ventrale lijn tussen beide trochanters.|Os femoris
Crista intertrochanterica|Dorsale kam tussen beide trochanters.|Os femoris
Epicondylus medialis (femur)|Mediale knobbel boven condylus van dijbeen.|Os femoris
Epicondylus lateralis (femur)|Laterale knobbel boven condylus van dijbeen.|Os femoris
Condylus medialis (femur)|Mediale distale gewrichtsknobbel van dijbeen.|Os femoris
Condylus lateralis (femur)|Laterale distale gewrichtsknobbel van dijbeen.|Os femoris
Facies patellaris|Ventrale groeve tussen femurcondylen voor knieschijf.|Os femoris
Caput fibulae|Proximale kop van kuitbeen.|Fibula
Collum fibulae|Hals waar n. fibularis communis omheen loopt.|Fibula
Corpus fibulae|Schacht van kuitbeen.|Fibula
Malleolus lateralis|Buitenste enkelknobbel.|Fibula
Malleolus medialis|Binnenste enkelknobbel.|Tibia
Condylus medialis (tibia)|Mediale proximale gewrichtsknobbel van scheenbeen.|Tibia
Condylus lateralis (tibia)|Laterale proximale gewrichtsknobbel van scheenbeen.|Tibia
Tuberositas tibiae|Ventrale knobbel voor aanhechting patellaband.|Tibia
Eminentia intercondylaris|Verdikking tussen beide tibiale gewrichtsvlakken.|Tibia
Tuber calcanei|Achterste knobbel van hielbeen.|Calcaneus
Os cuneiforme mediale|Mediaal wiggenbeen voor eerste metatarsaal.
Os cuneiforme intermedium|Middelste wiggenbeen voor tweede metatarsaal.
Os cuneiforme laterale|Lateraal wiggenbeen voor derde metatarsaal.
Metatarsus|Vijf middenvoetsbeenderen tussen tarsus en tenen.
Phalanx proximalis (pedis)|Teenkootje direct voorbij MTP.
Phalanx media (pedis)|Middelste teenkootje, afwezig bij hallux.
Phalanx distalis (pedis)|Eindkootje van de teen.
Symphysis pubica|Vezelkraakbeenverbinding tussen beide pubisbeenderen.
Articulatio sacroiliaca|Gewricht tussen sacrum en ilium.
Ligamentum inguinale|Band van SIAS naar tuberculum pubicum.
Membrana obturatoria|Vlies dat het foramen obturatum grotendeels afsluit.
Ligamentum sacrospinale|Verbindt sacrum met spina ischiadica.
Ligamentum sacrotuberale|Verbindt sacrum met tuber ischiadicum.
Ligamentum iliolumbale|Band tussen lumbale dwarsuitsteeksels en ilium.
Ligamentum longitudinale anterius|Loopt voorzijde langs de wervellichamen.
Articulatio coxae|Kogelgewricht tussen acetabulum en femurkop.
Ligamentum iliofemorale|Krachtige voorste heupband remt hyperextensie.
Ligamentum pubofemorale|Voor-onderste heupband remt extreme abductie.
Ligamentum ischiofemorale|Achterste kapselband van heup.
Ligamentum capitis femoris|Band van fovea femoriskop naar acetabulaire inkeping.
Articulatio genus|Samengesteld kniegewricht.
Articulatio femorotibialis|Gewricht van femurcondylen met tibia.
Articulatio femoropatellaris|Glijgewricht knieschijf tegen femur.
Articulatio tibiofibularis|Proximaal gewricht tussen tibia en fibula.
Syndesmosis tibiofibularis|Vezelige verbinding bij distale tibia en fibula.
Membrana interossea cruris|Vlies tussen tibia en fibula.
Ligamentum patellae|Vervolg quadricepspees naar tuberositas tibiae.
Ligamentum collaterale fibulare|Laterale knieband naar fibulakop.
Ligamentum collaterale tibiale|Mediale knieband, verbonden met mediale meniscus.
Meniscus medialis|C-vormige mediale kraakbeenschijf in knie.
Meniscus lateralis|Meer cirkelvormige laterale kraakbeenschijf in knie.
Ligamentum cruciatum anterius|Remt voorwaartse translatie tibia.
Ligamentum cruciatum posterius|Remt achterwaartse translatie tibia.
Articulatio talocruralis|Bovenste spronggewricht voor dorsaal- en plantairflexie.
Articulatio subtalaris|Achterste verbinding talus en calcaneus.
Articulatio talocalcaneonavicularis|Voorste deel onderste spronggewricht.
Articulatio metatarsophalangealis|Gewricht tussen metatarsaal en proximale teenfalanx.
Ligamentum talofibulare anterius|Laterale enkelband tussen fibula en talus aan voorzijde.
Ligamentum talofibulare posterius|Laterale enkelband tussen fibula en talus aan achterzijde.
Ligamentum calcaneofibulare|Laterale enkelband tussen fibula en calcaneus.
Ligamentum deltoideum|Sterke mediale waaierband van enkel.
Ligamentum tibiofibulare anterius|Voorste band die distale syndesmose versterkt.
Ligamentum tibiofibulare posterius|Achterste band die distale syndesmose versterkt.
Ligamentum calcaneonaviculare plantare|Ondersteunt taluskop en mediale voetboog.
Ligamentum plantare longum|Lange plantaire band van calcaneus naar voorvoet.
Ligamentum plantare breve|Korte plantaire verbinding tussen calcaneus en cuboideum.
Articulatio talotarsalis|Functionele naam voor onderste spronggewricht.
Cingulum pelvicum|Bekkengordel die de vrije onderste ledematen met het sacrale skelet verbindt.
Synchondrosis|Kraakbenige verbinding tussen groeiende onderdelen van het skelet.
Synostosis|Benige vergroeiing van twee oorspronkelijk losse botdelen.
Fovea capitis femoris|Kleine indeuking van de femurkop voor de band naar het acetabulum.|Os femoris
Fossa intercondylaris femoris|Dorsale ruimte tussen de twee femurcondylen.|Os femoris
Facies articularis patellae|Achterste gewrichtsoppervlak dat tegen het femur glijdt.|Patella
Basis patellae|Brede bovenrand van de knieschijf.|Patella
Apex patellae|Caudale punt van de knieschijf.|Patella
Corpus tibiae|Schacht van het gewichtdragende onderbeenbot.|Tibia
Margo anterior tibiae|Voelbare voorste scherpe rand van het scheenbeen.|Tibia
Margo interosseus tibiae|Laterale rand waaraan het tussenbeenvlies aanhecht.|Tibia
Margo interosseus fibulae|Mediale rand waaraan het tussenbeenvlies aanhecht.|Fibula
Incisura fibularis tibiae|Laterale distale tibia-uitsparing voor de fibula.|Tibia
Facies articularis inferior tibiae|Distaal gewrichtsvlak voor de trochlea tali.|Tibia
Facies articularis malleoli lateralis|Gewrichtsvlak aan de mediale zijde van de buitenenkel.|Fibula
Caput tali|Voorrond uiteinde van de talus dat in het naviculare past.|Os tali
Collum tali|Versmalling tussen kop en lichaam van het sprongbeen.|Os tali
Corpus tali|Grote achterste gedeelte van het sprongbeen met de gewrichtsrol.|Os tali
Trochlea tali|Bovenste gewrichtsrol die in de enkelvork past.|Os tali
Sustentaculum tali|Mediale ondersteuning van de talus op de calcaneus.|Calcaneus
Tarsus|Voetwortel bestaande uit zeven beenderen.
Pes|Volledige voet, bestaande uit tarsus, metatarsus en phalanges.
Crus|Onderbeen tussen knie en enkel.
Articulatio tarsometatarsalis|Gewrichten tussen voetwortelbeenderen en middenvoetsbeenderen.
Articulatio calcaneocuboidea|Verbinding van calcaneus met os cuboideum.
Articulatio tarsi transversa|Functionele Chopart-lijn tussen talus/naviculare en calcaneus/cuboideum.
Articulatio interphalangealis hallucis|Enige IP-gewricht van de grote teen.
Articulatio interphalangealis proximalis (pedis)|Gewricht tussen de eerste twee teenkootjes van II–V.
Articulatio interphalangealis distalis (pedis)|Gewricht tussen de laatste twee teenkootjes van II–V.
Labrum acetabulare|Kraakbeenring die de heupkom verdiept.
Ligamentum transversum acetabuli|Band die de incisura acetabuli overbrugt.
Capsula articularis (heup)|Omhulling van het kogelgewricht van femurkop en acetabulum.
Ligamentum sacroiliacum anterius|Ventrale vezelversterking tussen sacrum en ilium.
Ligamentum sacroiliacum posterius|Dorsale gewrichtsversterking van het sacro-iliacale gewricht.
Ligamentum sacroiliacum interosseum|Diepe sterke bindweefselverbinding tussen sacrum en ilium.
Genu varum|Beenstand waarbij de knieën uit elkaar staan als de enkels samenkomen.
Genu valgum|Beenstand waarbij de knieën naar elkaar wijzen als de enkels uit elkaar staan.
Nutation (sacrum)|Sacrumbasis kantelt ventrocaudaal ten opzichte van de ilia.
Contranutation (sacrum)|Sacrumbasis kantelt dorsocraniaal ten opzichte van de ilia.
Flexie (heup)|Dij voorwaarts bewegen in het sagittale vlak.
Extensie (heup)|Dij achterwaarts bewegen in het sagittale vlak.
Abductie (heup)|Dij lateraal van de middellijn bewegen.
Adductie (heup)|Dij naar de middellijn brengen.
Endorotatie (heup)|Dij naar binnen draaien rond de longitudinale as.
Exorotatie (heup)|Dij naar buiten draaien rond de longitudinale as.
Flexie (knie)|Hoek tussen bovenbeen en onderbeen verkleinen.
Extensie (knie)|Onderbeen strekken ten opzichte van het bovenbeen.
Endorotatie (knie)|Naar binnen draaien van de tibia ten opzichte van femur bij gebogen knie.
Exorotatie (knie)|Naar buiten draaien van de tibia ten opzichte van femur bij gebogen knie.
Dorsiflexie (enkel)|Voetrug naar de voorzijde van het onderbeen bewegen.
Plantairflexie (enkel)|Voet in de richting van de voetzool bewegen.
Inversie (voet)|Voetzool naar mediaal kantelen, vooral in het onderste spronggewricht.
Eversie (voet)|Voetzool naar lateraal kantelen, vooral in het onderste spronggewricht.
Abductie (tenen)|Tenen van de tweede teen af spreiden.
Adductie (tenen)|Tenen naar de tweede teen toe brengen.
Flexie (tenen)|Tenen naar de plantaire zijde buigen.
Extensie (tenen)|Tenen naar de dorsale zijde bewegen.
@9
Musculus iliacus|Spier vanuit fossa iliaca naar trochanter minor.
Musculus gluteus maximus|Grote bilspier, strekt en exoroteert heup.
Musculus gluteus minimus|Diepe kleine bilspier, abduceert en stabiliseert bekken.
Musculus tensor fasciae latae|Spant tractus iliotibialis, flexie en abductie heup.
Musculus obturatorius internus|Diepe heuprotator met pees door foramen ischiadicum minus.
Musculus obturatorius externus|Diepe exorotator vanuit buitenzijde membrana obturatoria.
Musculus gemellus superior|Kleine exorotator boven obturatorinternuspees.
Musculus gemellus inferior|Kleine exorotator onder obturatorinternuspees.
Musculus quadratus femoris|Vierkante diepe exorotator achter heup.
Musculus adductor brevis|Korte adductor diep van longus.
Musculus adductor magnus|Grote mediale dijspier met adductor- en hamstringdeel.
Musculus pectineus|Korte spier bij lies voor heupflexie en adductie.
Musculus rectus femoris|Quadricepsdeel dat heup buigt en knie strekt.
Musculus vastus lateralis|Grote laterale knie-extensor.
Musculus vastus medialis|Mediale knie-extensor met vezels bij patella.
Musculus vastus intermedius|Diepe knie-extensor onder rectus femoris.
Musculus biceps femoris|Laterale hamstring naar fibulakop.
Musculus semitendinosus|Hamstring met lange distale pees in pes anserinus.
Musculus semimembranosus|Diepere mediale hamstring met brede proximale pees.
Pes anserinus|Gezamenlijke aanhechtingszone van sartorius, gracilis en semitendinosus.
Musculus extensor hallucis longus|Strekt hallux vanuit voorste onderbeenloge.
Musculus extensor digitorum longus (pedis)|Strekt tenen II–V vanuit voorste onderbeenloge.
Musculus fibularis tertius|Helpt dorsiflexie en eversie aan voorzijde onderbeen.
Musculus fibularis longus|Evertor met pees onder voetzool naar straal I.
Musculus fibularis brevis|Evertor naar basis vijfde metatarsaal.
Musculus gastrocnemius|Tweekoppige oppervlakkige kuitspier, overspant knie en enkel.
Musculus plantaris|Kleine kuitspier met lange slanke pees.
Tendo calcaneus|Achillespees van triceps surae naar hielbeen.
Musculus popliteus|Ontgrendelt de gestrekte knie.
Musculus tibialis posterior|Inverteert en ondersteunt mediale voetboog.
Musculus flexor digitorum longus (pedis)|Buigt tenen II–V vanuit diepe achterloge.
Musculus flexor hallucis longus|Buigt distale hallux en ondersteunt afzet.
Retinaculum flexorum (pedis)|Dak van tarsale tunnel achter mediale malleolus.
Musculus extensor digitorum brevis|Korte strekker van tenen II–IV op voetrug.
Musculus extensor hallucis brevis|Korte strekker van hallux op voetrug.
Musculus abductor hallucis|Mediale voetzoolspier die hallux abduceert.
Musculus flexor hallucis brevis|Buigt MTP van hallux via sesambeentjes.
Musculus adductor hallucis|Trekt hallux naar tweede teen.
Musculus abductor digiti minimi (pedis)|Laterale voetzoolspier, abduceert teen V.
Musculus flexor digiti minimi brevis (pedis)|Buigt MTP van kleine teen.
Musculus opponens digiti minimi (pedis)|Variabele kleine spier van vijfde voetstraal.
Musculus flexor digitorum brevis|Oppervlakkige voetzoolspier, buigt PIP II–V.
Musculus quadratus plantae|Corrigeert trekrichting lange teenbuiger.
Musculi lumbricales (pedis)|Buigen MTP en strekken IP van tenen.
Musculi interossei plantares|Drie plantaire spieren die tenen adduceren.
Musculi interossei dorsales (pedis)|Vier dorsale spieren die tenen abduceren.
Musculus iliopsoas|Samengestelde heupflexor met psoas major en iliacus.
Musculus quadriceps femoris|Vierkoppige extensor van de knie.
Musculus triceps surae|Kuitspiergroep gevormd door gastrocnemius en soleus.
Caput longum musculi bicipitis femoris|Hamstringkop vanaf tuber ischiadicum.
Caput breve musculi bicipitis femoris|Korte kop van de biceps femoris vanaf de femurschacht.
Caput mediale musculi gastrocnemii|Mediale kop van de oppervlakkige kuitspier.
Caput laterale musculi gastrocnemii|Laterale kop van de oppervlakkige kuitspier.
Tractus iliotibialis|Verdikte laterale fascie van heup tot proximale tibia.
Fascia lata|Sterke omhullende fascie van het bovenbeen.
Fascia cruris|Bindweefselomhulsel van de onderbeenspiercompartimenten.
Compartiment anterius cruris|Voorste onderbeenloge met dorsaalflexoren en n. fibularis profundus.
Compartiment laterale cruris|Laterale onderbeenloge met evertoren en n. fibularis superficialis.
Compartiment posterius superficiale cruris|Oppervlakkige achterste onderbeenloge met de grote plantairflexoren.
Compartiment posterius profundum cruris|Diepe achterste onderbeenloge met lange teenflexoren en tibialis posterior.
Canalis malleolaris (tarsale tunnel)|Ruimte achter de mediale malleolus onder retinaculum flexorum.
Arteria tibialis posterior|Slagader in de diepe posterieure onderbeenloge achter de mediale enkel.
Venae tibiales posteriores|Begeleidende diepe venen achter de mediale enkel.
Nervus tibialis|Zenuw tussen de achterste tibiale vaten en lange halluxflexor bij de mediale enkel.
Nervus femoralis|Zenuw voor onder meer quadriceps, iliacus en sartorius.
Nervus obturatorius|Belangrijkste motorische zenuw van de mediale dijloge.
Nervus gluteus superior|Zenuw voor gluteus medius, minimus en tensor fasciae latae.
Nervus gluteus inferior|Zenuw voor gluteus maximus.
Nervus ischiadicus|Grote zenuw voor hamstrings via zijn tibiale en fibulaire componenten.
Nervus fibularis profundus|Zenuw van de anterieure onderbeenloge.
Nervus fibularis superficialis|Zenuw van de laterale onderbeenloge.
Nervus plantaris medialis|Tibiale eindtak naar een deel van de intrinsieke voetspieren.
Nervus plantaris lateralis|Tibiale eindtak naar de meeste intrinsieke voetspieren.
Pronatie (voet)|Combinatie van eversie, abductie en dorsiflexie.
Supinatie (voet)|Combinatie van inversie, adductie en plantairflexie.
@10
Plexus lumbalis|Zenuwvlecht in psoas, hoofdzakelijk L1–L4.
Truncus lumbosacralis|Bundel L4–L5 op weg naar sacrale plexus.
Plexus sacralis|Zenuwvlecht aan voorzijde piriformis richting bil en been.
Nervus iliohypogastricus|Lumbale zenuw naar buikwand en suprapubische huid.
Nervus ilioinguinalis|Lumbale zenuw door lieskanaal naar huid lies.
Nervus genitofemoralis|Zenuw over voorzijde psoas, splitst in genitale en femorale tak.
Nervus cutaneus femoris lateralis|Sensibele zenuw laterale dij, bij SIAS.
Nervus gluteus inferior|Naar gluteus maximus door infrapiriforme opening.
Nervus cutaneus femoris posterior|Sensibele zenuw naar achterzijde dij.
Nervus pudendus|Zenuw naar perineum, draait rond spina ischiadica.
Nervus plantaris medialis|Mediale plantaire eindtak van tibialis.
Nervus plantaris lateralis|Laterale plantaire eindtak van tibialis.
Plexus coccygeus|Kleine zenuwvlecht bij stuitbeen.
Foramen ischiadicum majus|Grote opening gevormd door incisura en bekkenbanden.
Foramen ischiadicum minus|Kleine opening onder sacrospinale band.
Foramen suprapiriforme|Ruimte boven piriformis voor bovenste gluteale bundel.
Foramen infrapiriforme|Ruimte onder piriformis voor onder andere ischiadicus.
Arteria iliaca communis|Grote arterie die splitst in interne en externe iliaca.
Arteria iliaca interna|Slagader naar bekkenorganen en bil.
Arteria iliaca externa|Wordt femoralis onder liesband.
Arteria femoralis|Hoofdslagader van de dij.
Arteria profunda femoris|Diepe slagader die vooral dijspieren verzorgt.
Arteria poplitea|Voortzetting van femoralis in knieholte.
Arteria tibialis anterior|Loopt naar voorste onderbeenloge en wordt dorsalis pedis.
Arteria tibialis posterior|Loopt in diepe achterloge naar voetzool.
Arteria fibularis|Tak naar laterale en diepe achterste onderbeenregio.
Arteria dorsalis pedis|Voortzetting voorste tibiale arterie op voetrug.
Arteria plantaris medialis|Mediale plantaire arterie.
Arteria plantaris lateralis|Laterale plantaire arterie.
Vena iliaca externa|Voert veneus bloed van been naar bekken.
Vena femoralis|Diepe hoofdvene dij.
Vena poplitea|Diepe vene in knieholte.
Venae tibiales anteriores|Diepe venen die voorste tibiale arterie begeleiden.
Venae tibiales posteriores|Diepe venen die achterste tibiale arterie begeleiden.
Venae fibulares|Diepe venen die fibulaire arterie begeleiden.
Vena saphena magna|Lange oppervlakkige vene langs mediale zijde been en dij.
Vena saphena parva|Oppervlakkige vene achter op onderbeen.
Venae perforantes|Verbinden oppervlakkig met diep veneus systeem.
Plexus lumbosacralis|Alle lumbale en sacrale zenuwvlechten samen.
Ramus ventralis L4|Deel van de lumbale plexus dat ook vezels afgeeft naar de lumbosacrale stam.
Ramus ventralis L5|Vormt met vezels uit L4 de truncus lumbosacralis.
Foramina sacralia pelvina|Openingen aan de bekkenzijde van het sacrum waar ventrale sacrale takken uittreden.|Os sacrum
Nervus coccygeus|Kleine spinale zenuw bij het staartbeen die bijdraagt aan de coccygeale plexus.
Nervus saphenus|Lange sensibele eindtak van de femorale zenuw naar de mediale onderbeen- en voetregio.
Nervus suralis|Sensibele zenuw aan posterolaterale zijde van het onderbeen en laterale voetrand.
Musculus piriformis|Diepe bilspier die het grote zitbeengat in boven- en onderdoorgang verdeelt.
Ligamentum sacrospinale|Band van sacrum naar spina ischiadica; begrenst de zitbeengaten.
Ligamentum sacrotuberale|Band van sacrum naar tuber ischiadicum; begrenst het kleine zitbeengat.
Vena iliaca communis|Ontstaat uit de interne en externe iliacale venen.
Vena iliaca interna|Verzamelt bloed uit het bekken.
Vena cava inferior|Grote vene waarin de beide gemeenschappelijke iliacale venen samenkomen.
Arcus plantaris profundus|Arteriële boog in de voetzool.
Arteria epigastrica inferior|Tak van a. iliaca externa naar de voorste buikwand.
Arteria circumflexa ilium profunda|Tak langs de diepe zijde van de crista iliaca.
Arteria circumflexa ilium superficialis|Oppervlakkige femorale tak richting spina iliaca anterior superior.
Arteria circumflexa femoris medialis|Belangrijke arterie voor het proximale femur en femurkop.
Arteria circumflexa femoris lateralis|Arterie met takken naar de laterale dij.
Arteria descendens genus|Distaal femorale tak die bijdraagt aan de knievaatverbindingen.
Arteria genus superior medialis|Bovenste mediale geniculate tak rond de knie.
Arteria genus superior lateralis|Bovenste laterale geniculate tak rond de knie.
Arteria genus media|Diepe popliteale tak naar interne kniestructuren.
Arteria genus inferior medialis|Onderste mediale geniculate tak.
Arteria genus inferior lateralis|Onderste laterale geniculate tak.
Arteriae surales|Popliteale takken voor met name de kuitspieren.
Arteria recurrens tibialis anterior|Terugkerende tak naar het arteriële netwerk rond de knie.
Arteria malleolaris anterior medialis|Arterie naar het anteromediale enkelgebied.
Arteria malleolaris anterior lateralis|Arterie naar het anterolaterale enkelgebied.
Arteria arcuata|Boogvormige voetrugslagader voor dorsale middenvoetsarteriën.
Arteriae metatarsales dorsales|Dorsale arteriële takken tussen middenvoetsbeenderen.
Arteriae metatarsales plantares|Plantaire arteriële takken tussen middenvoetsbeenderen.
Nervi clunium inferiores|Sensibele takken naar de onderste bilstreek.
Nervus musculi piriformis|Rechtstreekse sacrale plexustak naar piriformis.
Nervus musculi obturatorii interni|Sacrale plexustak die ook gemellus superior innerveert.
Nervus musculi quadrati femoris|Sacrale plexustak die ook gemellus inferior innerveert.
@11
Malleus|Gehoorsbeentje bevestigd aan trommelvlies.
Incus|Middelste gehoorsbeentje tussen hamer en stijgbeugel.
Stapes|Gehoorsbeentje met voetplaat in ovaal venster.
Sinus frontalis|Luchtholte in os frontale.
Sinus maxillaris|Grote neusbijholte in bovenkaak.
Sinus sphenoidalis|Luchtholte in corpus van wiggenbeen.
Cellulae ethmoidales|Luchtcellen in zeefbeen.
Sutura coronalis|Naad tussen frontale en beide parietalia.
Sutura sagittalis|Naad tussen beide parietalia.
Sutura lambdoidea|Naad tussen parietalia en occipitale.
Sutura squamosa|Naad tussen temporale en parietale.
Fonticulus anterior|Grote voorste fontanel tussen frontale en parietalia.
Fonticulus posterior|Kleine achterste fontanel bij sagittale en lambdoïde naad.
Fonticulus sphenoidalis|Voorste laterale fontanel bij pterion.
Fonticulus mastoideus|Achterste laterale fontanel bij asterion.
Fossa cranii anterior|Voorste schedelgroeve voor frontale hersenkwabben.
Fossa cranii media|Middelste groeve voor temporale kwabben en hypofyse.
Fossa cranii posterior|Achterste groeve voor cerebellum en hersenstam.
Foramen magnum|Grote opening voor overgang hersenstam naar ruggenmerg.|Os occipitale
Condylus occipitalis|Gewrichtsknobbel naast foramen magnum voor atlas.|Os occipitale
Pars basilaris ossis occipitalis|Deel van achterhoofdsbeen vóór foramen magnum.|Os occipitale
Pars lateralis ossis occipitalis|Deel van achterhoofdsbeen naast foramen magnum.|Os occipitale
Squama occipitalis|Platte schub achter foramen magnum.|Os occipitale
Protuberantia occipitalis externa|Tastbare knobbel midden op achterhoofd.|Os occipitale
Canalis nervi hypoglossi|Kanaal bij occipitale condylus voor CN XII.|Os occipitale
Canalis condylaris|Kanaal achter condylus voor emissaire vene.|Os occipitale
Tuberculum pharyngeum|Knobbeltje voor faryngeale aanhechting op basilaire deel.|Os occipitale
Linea nuchalis inferior|Onderste neklijn van occipitale.|Os occipitale
Linea nuchalis superior|Bovenste neklijn van occipitale.|Os occipitale
Eminentia cruciformis|Kruisvormige verhevenheid binnen achterhoofdsbeen.|Os occipitale
Sulcus sinus transversi|Dwarse veneuze sinusgroeve binnen achterhoofdsbeen.|Os occipitale
Sulcus sinus sagittalis superioris|Groef in de middellijn van schedeldak voor bovenste sagittale sinus.
Pars nasalis ossis frontalis|Neusdeel van voorhoofdsbeen.|Os frontale
Pars orbitalis ossis frontalis|Horizontaal deel dat orbitadak vormt.|Os frontale
Squama frontalis|Verticaal voorhoofdsdeel.|Os frontale
Incisura ethmoidalis|Uitsparing tussen orbitadelen voor zeefbeen.|Os frontale
Processus zygomaticus (frontale)|Lateraal uitsteeksel van voorhoofdsbeen naar jukbeen.|Os frontale
Foramen supraorbitale|Doorgang bij bovenrand oogkas voor supraorbitale bundel.|Os frontale
Margo supraorbitalis|Bovenste benige rand van oogkas.|Os frontale
Ala major|Grote vleugel van wiggenbeen.|Os sphenoideum
Ala minor|Kleine vleugel boven fissura orbitalis superior.|Os sphenoideum
Facies orbitalis (sphenoidale)|Orbitavlak van grote wiggenbeenvleugel.|Os sphenoideum
Processus pterygoideus|Naar beneden gerichte vleugeluitloper van wiggenbeen.|Os sphenoideum
Fissura orbitalis superior|Spleet tussen grote en kleine vleugel voor III, IV, V1 en VI.|Os sphenoideum
Canalis opticus|Doorgang voor n. opticus en a. ophthalmica.|Os sphenoideum
Sella turcica|Turks zadel boven corpus sphenoidale.|Os sphenoideum
Fossa hypophysialis|Uitholling in sella voor hypofyse.|Os sphenoideum
Foramen rotundum|Ronde doorgang voor V2.|Os sphenoideum
Foramen ovale|Ovale doorgang voor V3.|Os sphenoideum
Foramen spinosum|Kleine doorgang voor a. meningea media.|Os sphenoideum
Margo frontalis (parietale)|Voorste rand van wandbeen.|Os parietale
Margo squamosus (parietale)|Onderste rand van wandbeen aan slaapbeen.|Os parietale
Margo occipitalis (parietale)|Achterrand van wandbeen.|Os parietale
Margo sagittalis (parietale)|Bovenrand van wandbeen in middellijn.|Os parietale
Sulci arteriosi|Vertakkende arteriële groeven aan binnenzijde wandbeen.|Os parietale
Pars petrosa ossis temporalis|Rotsbeen dat binnenoor bevat.|Os temporale
Pars squamosa ossis temporalis|Platte laterale slaapbeenschub.|Os temporale
Pars tympanica ossis temporalis|Deel slaapbeen rondom externe gehoorgang.|Os temporale
Processus styloideus (temporale)|Slank uitsteeksel onder slaapbeen.|Os temporale
Processus zygomaticus (temporale)|Voorwaarts uitsteeksel naar jukbeen.|Os temporale
Processus mastoideus|Tastbare knobbel achter uitwendige gehoorgang.|Os temporale
Porus acusticus externus|Benige ingang uitwendige gehoorgang.|Os temporale
Fossa mandibularis|Gewrichtsgroeve voor mandibulaire kop.|Os temporale
Porus acusticus internus|Ingang in rotsbeen voor VII en VIII.|Os temporale
Sulcus sinus sigmoidei|S-vormige groeve voor veneuze sinus.|Os temporale
Canalis caroticus|Kanaal in rotsbeen voor interne carotis.|Os temporale
Canalis facialis|Kanaal in slaapbeen voor CN VII.|Os temporale
Foramen stylomastoideum|Uitgang van facialis tussen styloïd en mastoïd.|Os temporale
Fossa jugularis|Groeve voor bulbus jugularis interna.|Os temporale
Crista galli|Opstaande middellijnkam van zeefbeen voor falx cerebri.|Os ethmoideum
Lamina perpendicularis ossis ethmoidalis|Verticale plaat in benig neustussenschot.|Os ethmoideum
Lamina cribrosa|Zeefplaat waar reukzenuwvezels doorlopen.|Os ethmoideum
Sinus sagittalis superior|Veneuze durale sinus boven in falx cerebri.
Sinus transversus|Dwarse durale veneuze afvoer naar sigmoïdale sinus.
Sinus sigmoideus|S-vormige durale sinus die overgaat in interne jugularis.
Arteria carotis interna|Slagader naar hersenen via canalis caroticus.
Arteria vertebralis|Slagader naar schedel via foramen magnum.
Arteria meningea media|Dura-arterie via foramen spinosum.
Calvaria|Schedeldak van voorhoofdsbeen, wandbeenderen en deel van het achterhoofdsbeen.
Basis cranii externa|Onderzijde van schedelbasis zichtbaar van buitenaf.
Basis cranii interna|Binnenzijde schedelbasis met drie schedelgroeven.
Cavitas nasi|Benige neusholte tussen gezichtsschedel en voorste schedelbasis.
Neurocranium|Botomhulling rond de hersenen.
Viscerocranium|Skelet van het aangezicht.
Atlas (C1)|Eerste halswervel die articuleert met de occipitale condylen.
Clivus|Schuin oplopend botvlak tussen foramen magnum en sella turcica.
Facies interna ossis parietalis|Binnenvlak van het wandbeen met vasculaire groeven.|Os parietale
Facies externa ossis parietalis|Convex buitenvlak van het wandbeen.|Os parietale
Sulcus sinus sagittalis superioris (frontale)|Groeve aan de endocraniale zijde van het voorhoofdsbeen voor de bovenste sagittale sinus.|Os frontale
Sulcus sinus sagittalis superioris (parietale)|Groeve langs de sagittale rand van het wandbeen.|Os parietale
Sulcus sinus sagittalis superioris (occipitale)|Groeve boven de eminentia cruciformis aan de endocraniale achterhoofdszijde.|Os occipitale
Foramen jugulare|Doorgang tussen slaapbeen en achterhoofdsbeen voor onder meer CN IX–XI.
Foramen lacerum|Onregelmatige opening in de schedelbasis tussen drie botten.
Nervus olfactorius|CN I loopt met fijne vezels door de lamina cribrosa.
Nervus opticus|CN II komt via de canalis opticus in de orbita.
Nervus oculomotorius|CN III bereikt de orbita via de fissura orbitalis superior.
Nervus trochlearis|CN IV loopt via de bovenste orbitaspleet.
Nervus trigeminus|CN V met drie grote sensorische en deels motorische takken.
Nervus ophthalmicus|Eerste trigeminustak, treedt via de fissura orbitalis superior de orbita binnen.
Nervus maxillaris|Tweede trigeminustak, loopt door het foramen rotundum.
Nervus mandibularis|Derde trigeminustak, loopt door het foramen ovale.
Nervus abducens|CN VI loopt via de bovenste orbitaspleet naar de rechte laterale oogspier.
Nervus facialis|CN VII loopt via de binnenste gehoorgang en het aangezichtskanaal naar buiten.
Nervus vestibulocochlearis|CN VIII gebruikt de interne gehoorgang voor gehoor en evenwicht.
Nervus cochlearis|Deel van CN VIII dat auditieve informatie uit cochlea geleidt.
Nervus vestibularis|Deel van CN VIII dat evenwichtsinformatie doorgeeft.
Nervus glossopharyngeus|CN IX verlaat de schedel door het foramen jugulare.
Nervus vagus|CN X verlaat de schedel door het foramen jugulare.
Nervus accessorius|CN XI verlaat de schedel door het foramen jugulare.
Nervus hypoglossus|CN XII loopt door de canalis nervi hypoglossi.
Arteria carotis communis|Grote halsarterie die splitst in de interne en externe carotis.
Vena jugularis interna|Veneuze afvoer uit de schedel als voortzetting van de sinus sigmoideus.
Arteria ophthalmica|Arterie die samen met de oogzenuw door het optische kanaal loopt.
Nervus supraorbitalis|Sensibele V1-tak die door de supraorbitale opening loopt.
@12
Concha nasalis inferior|Afzonderlijk gepaard bot dat onderste neusschelp vormt.
Os hyoideum|Tongbeen dat via spieren en banden wordt opgehangen.
Corpus mandibulae|Horizontale tanddragende onderkaakschacht.|Mandibula
Ramus mandibulae|Opstijgend achterste deel onderkaak.|Mandibula
Caput mandibulae|Gewrichtskop van onderkaak.|Mandibula
Angulus mandibulae|Hoek tussen corpus en ramus.|Mandibula
Incisura mandibulae|Inkeping tussen beide bovenste mandibulauitsteeksels.|Mandibula
Processus coronoideus (mandibula)|Voorste uitsteeksel van ramus voor temporalis.|Mandibula
Processus condylaris|Achterste gewrichtsuitsteeksel van ramus.|Mandibula
Linea obliqua|Schuine lijn op buitenzijde mandibulacorpus.|Mandibula
Foramen mandibulae|Ingang van mandibulair kanaal aan binnenzijde ramus.|Mandibula
Foramen mentale|Uitgang voor mentale zenuw aan voorzijde onderkaak.|Mandibula
Pars alveolaris mandibulae|Tanddragende rand van onderkaak.|Mandibula
Linea mylohyoidea|Schuine kam binnenzijde onderkaak voor mylohyoideus.|Mandibula
Fossa digastrica|Uitholling binnenzijde kin voor voorste digastricusbuik.|Mandibula
Margo infraorbitalis|Onderste oogkasrand op bovenkaak.|Maxilla
Foramen infraorbitale|Uitgang voor infraorbitale zenuw onder oogkas.|Maxilla
Processus alveolaris maxillae|Tanddragend uitsteeksel van bovenkaak.|Maxilla
Processus frontalis maxillae|Opstijgend uitsteeksel richting voorhoofdsbeen.|Maxilla
Processus zygomaticus (maxilla)|Uitsteeksel van bovenkaak richting jukbeen.|Maxilla
Processus palatinus maxillae|Horizontale plaat voorste harde gehemelte.|Maxilla
Lamina horizontalis ossis palatini|Horizontaal deel van gehemeltebeen.|Os palatinum
Lamina perpendicularis ossis palatini|Verticale plaat in laterale neuswand.|Os palatinum
Processus orbitalis ossis palatini|Klein uitsteeksel naar bodem van oogkas.|Os palatinum
Orbita|Benige oogkas gevormd door zeven botten.
Fissura orbitalis inferior|Spleet tussen orbitavloer en laterale wand.
Palatum durum|Benige scheiding tussen mond- en neusholte.
Palatum molle|Spierige achterste voortzetting van gehemelte.
Septum nasi|Structuur die beide neushelften scheidt.
Fossa pterygopalatina|Kleine diepe ruimte achter maxilla met V2 en vaatvertakkingen.
Fossa temporalis|Ruimte lateraal schedel boven jukboog voor temporalis.
Fossa infratemporalis|Ruimte onder slaapgroeve met pterygoïde spieren en V3.
Foramen lacerum|Onregelmatige opening grotendeels gevuld met kraakbeen.
Foramen jugulare|Opening tussen temporale en occipitale voor IX, X, XI en veneuze afvoer.
Arcus zygomaticus|Benige brug van os zygomaticum en processus zygomaticus van os temporale.
Collum mandibulae|Versmald deel direct onder de kaakkop.|Mandibula
Canalis mandibulae|Kanaal in de onderkaak voor de onderste alveolaire zenuw en vaten.|Mandibula
Nervus alveolaris inferior|V3-tak naar ondertanden via het foramen mandibulae.
Nervus mentalis|Eindtak van de onderste alveolaire zenuw, treedt uit via foramen mentale.
Nervus infraorbitalis|V2-tak die via de orbitabodem en infraorbitale opening naar het gezicht loopt.
Canalis infraorbitalis|Kanaal in de orbitabodem van de bovenkaak.|Maxilla
Foramen incisivum|Opening in het voorste harde gehemelte voor onder meer de nasopalatinale zenuw.|Maxilla
Foramen palatinum majus|Opening van het grote palatinale kanaal posterolateraal op het harde gehemelte.|Os palatinum
Foramina palatina minora|Kleine openingen voor zenuwen en vaten naar het zachte gehemelte.|Os palatinum
Nervus nasopalatinus|Zenuw naar het voorste harde gehemelte door canalis incisivus.
Processus frontalis ossis zygomatici|Craniaal jukbeenuitsteeksel dat met het voorhoofdsbeen articuleert.|Os zygomaticum
Processus temporalis ossis zygomatici|Dorsaal jukbeenuitsteeksel dat de jukboog mede vormt.|Os zygomaticum
Concha nasalis media|Middelste neusschelp, onderdeel van os ethmoidale.
Concha nasalis superior|Bovenste neusschelp, onderdeel van os ethmoidale.
Meatus nasi inferior|Neusgang onder de onderste neusschelp.
Meatus nasi medius|Neusgang onder de middelste neusschelp.
Meatus nasi superior|Neusgang onder de bovenste neusschelp.
Ductus nasolacrimalis|Voert traanvocht uit de traanzak af naar de onderste neusgang.
Corpus ossis hyoidei|Centrale lichaam van het tongbeen.|Os hyoideum
Cornu majus ossis hyoidei|Grote, naar achter gerichte hoorn van het tongbeen.|Os hyoideum
Cornu minus ossis hyoidei|Kleine hoorn bij overgang van tongbeenlichaam naar grote hoorn.|Os hyoideum
Canalis opticus|Doorgang naar de oogkas voor de oogzenuw en arteria ophthalmica.
Fissura orbitalis superior|Bovenste orbitaspleet voor onder meer CN III, IV, V1 en VI.
Sinus frontalis|Gepaarde neusholtebijholte in het voorhoofdsbeen.
Sinus maxillaris|Luchtgevulde bijholte in de maxilla.
Crista galli|Mediane projectie van het zeefbeen boven lamina cribrosa.|Os ethmoideum
Lamina perpendicularis ossis ethmoidalis|Verticale zeefbeenplaat in het benige neustussenschot.|Os ethmoideum
Ala major ossis sphenoidalis|Grote wiggenbeenvleugel, draagt bij aan de laterale orbitawand.|Os sphenoideum
Processus pterygoideus|Caudale uitlopers van het wiggenbeen, begrenzen de diepe aangezichtsregio.|Os sphenoideum
Nervus olfactorius|Eerste hersenzenuw voor reuk.
Nervus opticus|Tweede hersenzenuw voor visus.
Nervus oculomotorius|Derde hersenzenuw voor de meeste uitwendige oogspieren.
Nervus trochlearis|Vierde hersenzenuw naar de bovenste schuine oogspier.
Nervus trigeminus|Vijfde hersenzenuw, belangrijkste sensibiliteit van het aangezicht.
Nervus ophthalmicus|V1, eerste sensibele trigeminustak richting oog.
Nervus maxillaris|V2, tweede sensibele trigeminustak richting bovenkaak.
Nervus mandibularis|V3, derde trigeminustak, ook motorisch voor kauwspieren.
Nervus abducens|Zesde hersenzenuw naar de laterale rechte oogspier.
Nervus facialis|Zevende hersenzenuw voor onder meer mimiek.
Nervus vestibulocochlearis|Achtste hersenzenuw voor gehoor en evenwicht.
Nervus glossopharyngeus|Negende hersenzenuw, onder meer naar farynx en achterste tong.
Nervus vagus|Tiende hersenzenuw, onder meer naar strottenhoofd en inwendige organen.
Nervus accessorius|Elfde hersenzenuw naar SCM en trapezius.
Nervus hypoglossus|Twaalfde hersenzenuw voor de tongmotoriek.
@13
Regio sternocleidomastoidea|Halsgebied over het verloop van SCM.
Regio cervicalis anterior|Voorste halsgebied, onderverdeeld in vier driehoeken.
Regio cervicalis lateralis|Laterale halsdriehoek tussen SCM, trapezius en clavicula.
Regio cervicalis posterior|Achterste halsgebied met nekspieren.
Trigonum caroticum|Halsdriehoek met carotisbifurcatie en hypoglossus.
Trigonum submentale|Driehoek onder kin tussen beide voorste digastricusbuiken.
Trigonum submandibulare|Driehoek onder mandibula met onderkaakspeekselklier.
Trigonum musculare|Voorste halsdriehoek met infrahyoïdale spieren en schildklier.
Trigonum arteriae vertebralis|Diepe halsruimte rond oorsprong vertebrale arterie.
Lamina superficialis fasciae cervicalis|Omgeeft SCM en trapezius rondom hals.
Lamina pretrachealis|Fascielaag rond infrahyoïdale spieren.
Lamina prevertebralis|Fascielaag rond scaleni en prevertebrale spieren.
Vagina carotica|Schede rond carotis, interne jugularis en vagus.
Fascia visceralis|Fascie om halsorganen zoals larynx, trachea en schildklier.
Glandula submandibularis|Speekselklier onder kaak.
Glandula parotidea|Grote oorspeekselklier.
Glandula thyroidea|Schildklier vóór en naast trachea.
Larynx|Strottenhoofd tussen farynx en trachea.
Pharynx|Keelholte achter neus en mond.
Trachea|Luchtpijp tussen larynx en bronchi.
Oesophagus|Slokdarm achter trachea.
Musculus orbicularis oculi|Kringspier rond oogleden die oog sluit.
Musculus buccinator|Wangspier die voedsel tussen tanden houdt.
Articulatio temporomandibularis|Kaakgewricht tussen mandibula en slaapbeen.
Discus articularis (TMJ)|Vezelkraakbeenschijf die kaakgewricht in twee kamers deelt.
Ligamentum laterale (TMJ)|Laterale versterking van kaakgewrichtskapsel.
Ligamentum stylomandibulare|Band van processus styloideus naar mandibula.
Musculus masseter|Krachtige kaakheffer vanaf arcus zygomaticus.
Musculus pterygoideus medialis|Kauwspier aan binnenzijde mandibulahoek.
Musculus pterygoideus lateralis|Trekt mandibulakop en discus naar voren.
Musculus trapezius|Oppervlakkige spier tussen nek, rug en scapula.
Pars descendens musculi trapezii|Bovenste trapeziusdeel naar clavicula.
Pars transversa musculi trapezii|Middelste trapeziusdeel trekt scapula mediaal.
Pars ascendens musculi trapezii|Onderste trapeziusdeel trekt scapula caudomediaal.
Musculus digastricus|Twee spierbuiken verbonden via tussenpees aan tongbeen.
Venter anterior musculi digastrici|Voorste buik vanaf mandibula, n. mylohyoideus.
Venter posterior musculi digastrici|Achterste buik vanaf mastoïd, n. facialis.
Musculus geniohyoideus|Van kin naar tongbeen, trekt tongbeen voorwaarts.
Musculus stylohyoideus|Van styloïd naar tongbeen, heft tongbeen.
Musculus sternohyoideus|Van sternum naar tongbeen, trekt het caudaal.
Musculus sternothyroideus|Van sternum naar schildkraakbeen, daalt larynx.
Musculus thyrohyoideus|Van schildkraakbeen naar tongbeen, kan larynx heffen.
Musculus omohyoideus|Van scapula naar tongbeen via tussenpees.
Musculus scalenus anterior|Voorste laterale diepe halsspier naar eerste rib.
Musculus scalenus medius|Middelste scalene spier naar eerste rib.
Musculus scalenus posterior|Achterste scalene spier naar tweede rib.
Musculus longus colli|Diepe prevertebrale cervicale flexor.
Musculus longus capitis|Diepe prevertebrale hoofdbuiger.
Arteria carotis communis|Hoofdslagader hals die splitst in interna en externa.
Arteria carotis externa|Carotis die vooral aangezicht en hals verzorgt.
Arteria carotis interna|Carotis die zonder halstakken naar schedelbasis loopt.
Glomus caroticum|Chemoreceptor bij de carotisbifurcatie.
Sinus caroticus|Verwijding bij carotisbifurcatie met baroreceptoren.
Arteria subclavia|Slagader onder clavicula die takken naar hals en hersenen afgeeft.
Arteria vertebralis|Loopt door foramina transversaria richting hersenen.
Arteria thoracica interna|Tak subclavia naar voorste borstwand.
Truncus thyrocervicalis|Tak subclavia naar schildklier, hals en schouderblad.
Arteria thyroidea inferior|Tak thyrocervicale stam naar onderste schildklier.
Arteria transversa cervicis|Tak thyrocervicale stam dwars door hals.
Arteria suprascapularis|Tak richting bovenrand scapula.
Truncus costocervicalis|Stam naar diepe hals en bovenste ribruimten.
Arteria cervicalis profunda|Tak van costocervicale stam naar diepe nek.
Arteria intercostalis suprema|Tak naar bovenste achterste ribruimten.
Arteria thyroidea superior|Ventrale tak externe carotis naar bovenste schildklier.
Arteria lingualis|Ventrale tak externe carotis naar tong.
Arteria facialis|Ventrale tak externe carotis die over mandibularand loopt.
Arteria pharyngea ascendens|Mediale tak externe carotis naar farynx.
Arteria occipitalis|Dorsale tak externe carotis naar achterhoofd.
Arteria auricularis posterior|Dorsale tak externe carotis achter oorschelp.
Arteria maxillaris|Diepe eindtak externe carotis.
Arteria temporalis superficialis|Oppervlakkige eindtak externe carotis bij slaap.
Vena jugularis anterior|Veneus bloed van voorzijde hals.
Vena jugularis externa|Oppervlakkige halsvene over SCM.
Vena jugularis interna|Diepe vene in carotisschede vanuit schedel.
Vena brachiocephalica|Vormt uit interne jugularis en subclavia.
Vena subclavia|Vene onder sleutelbeen naar brachiocephalica.
Vena facialis|Vene die het aangezicht draineert.
Vena occipitalis|Vene vanuit achterhoofdsgebied.
Vena temporalis superficialis|Vene vanuit oppervlakkige slaapregio.
Plexus cervicalis|Zenuwvlecht van C1–C4 in hals.
Ansa cervicalis|Zenuwlus voor de meeste infrahyoïdale spieren.
Nervus olfactorius|CN I, reuk.
Nervus opticus|CN II, visus.
Nervus oculomotorius|CN III, stuurt meeste uitwendige oogspieren.
Nervus trochlearis|CN IV, innerveert obliquus superior.
Nervus trigeminus|CN V, aangezichtssensibiliteit en kauwspieren.
Nervus ophthalmicus|V1, sensibele tak naar voorhoofd en oogregio.
Nervus maxillaris|V2, sensibele tak naar middengezicht.
Nervus mandibularis|V3, sensibiliteit ondergezicht en motoriek kauwspieren.
Nervus abducens|CN VI, innerveert rectus lateralis.
Nervus facialis|CN VII, mimiek en onder andere smaak voorste tong.
Nervus vestibulocochlearis|CN VIII, gehoor en evenwicht.
Nervus glossopharyngeus|CN IX, onder andere smaak achterste tong.
Nervus vagus|CN X, onder andere larynx en parasympathische organen.
Nervus accessorius|CN XI, motoriek SCM en trapezius.
Nervus hypoglossus|CN XII, motoriek tong.
Cartilago thyroidea|Groot schildvormig larynxkraakbeen.
Cartilago cricoidea|Ringvormig kraakbeen onder schildkraakbeen.
Epiglottis|Bladvormig kraakbeen dat luchtweg bij slikken helpt beschermen.
Arcus zygomaticus|Benige jukboog van jukbeen en slaapbeen.
Os hyoideum|Tongbeen waaraan supra- en infrahyoïdale spieren aanhechten.
Protuberantia occipitalis externa|Palpabel botpunt op het achterhoofd.|Os occipitale
Processus mastoideus|Palpabel uitsteeksel achter het oor.|Os temporale
Mandibula|Onderkaak waarvan de onderrand de craniale halsgrens mede bepaalt.
Processus spinosus C7|Voelbaar doornuitsteeksel van de zevende halswervel.
Incisura jugularis sterni|Bovenste middellijninkeping van het manubrium.
Acromion|Voelbaar lateraal schouderdak van het schouderblad.|Scapula
Clavicula|Palpabel bot tussen sternum en schouderdak.
Nodi lymphatici submandibulares|Lymfeklieren onder de kaak in de submandibulaire driehoek.
Nodi lymphatici submentales|Lymfeklieren onder de kin.
Nodi lymphatici cervicales laterales|Lymfeklieren in de laterale halsregio.
Caput mandibulae|Gewrichtskop van de onderkaak.|Mandibula
Fossa mandibularis|Gewrichtskom van het slaapbeen voor de kaakkop.|Os temporale
Capsula articularis (TMJ)|Kapsel rond het kaakgewricht en de discus.
Ligamentum sphenomandibulare|Band van spina van het wiggenbeen naar lingula mandibulae.
Tuberculum articulare ossis temporalis|Benige voorste begrenzing van de kaakkom waar de condyl naartoe glijdt.|Os temporale
Caput sternale musculi sternocleidomastoidei|Mediale kop van SCM vanaf het manubrium.
Caput claviculare musculi sternocleidomastoidei|Laterale kop van SCM vanaf het mediale sleutelbeen.
Pars orbitalis musculi orbicularis oculi|Buitenste deel van de oogkringspier voor stevig sluiten.
Pars palpebralis musculi orbicularis oculi|Oogliddeel van de oogkringspier voor zacht sluiten.
Pars profunda musculi masseteris|Diep deel van de kauwspier dat de mandibula helpt heffen.
Caput superius musculi pterygoidei lateralis|Bovenste kop van de laterale vleugelspier met relatie tot kaakdiscus.
Caput inferius musculi pterygoidei lateralis|Onderste kop van de laterale vleugelspier naar collum mandibulae.
Musculi suprahyoidei|Vier spierparen boven het tongbeen die bij slikken en kaakopening helpen.
Musculi infrahyoidei|Vier spierparen onder het tongbeen die tongbeen en larynx positioneren.
Venter superior musculi omohyoidei|Bovenste buik van omohyoideus richting tongbeen.
Venter inferior musculi omohyoidei|Onderste buik van omohyoideus richting scapula.
Nervus mylohyoideus|Tak van n. alveolaris inferior naar mylohyoideus en voorste digastricusbuik.
Nervus hypoglossus (C1-vezels)|Vezels uit C1 die via de tongzenuw naar geniohyoideus en thyrohyoideus lopen.
Musculus rectus capitis anterior|Kleine prevertebrale spier van C1 naar het achterhoofdsbeen.
Musculus rectus capitis lateralis|Spier aan de zijkant van het atlanto-occipitale gewricht.
Truncus brachiocephalicus|Rechter hoofdstam van de aortaboog vóór splitsing in carotis communis en subclavia.
Arcus aortae|Boog van de aorta die de hoofd- en halsarteriën voedt.
Bifurcatio carotidis|Splitsing van de gemeenschappelijke carotis in interne en externe carotis.
Arteria cervicalis ascendens|Tak doorgaans uit de inferieure schildklierslagader naar diepe halsspieren.
Articulatio atlantooccipitalis|Gewricht tussen atlas en achterhoofdscondylen voor hoofdknikken.
Protrusie mandibulae|Onderkaak naar voren bewegen.
Retrusie mandibulae|Onderkaak terug naar achteren bewegen.
Adductie mandibulae|Onderkaak omhoog bewegen zodat de mond sluit.
Abductie mandibulae|Onderkaak omlaag bewegen zodat de mond opent.
Lateroflexie (hals)|Hoofd en hals zijwaarts buigen.
@14
Ligamentum longitudinale anterius|Band op voorzijde wervellichamen.
Ligamentum longitudinale posterius|Band op achterzijde wervellichamen binnen wervelkanaal.
Ligamenta flava|Elastische banden tussen opeenvolgende wervelbogen.
Ligamenta interspinalia|Banden tussen opeenvolgende doornuitsteeksels.
Ligamentum supraspinale|Band langs toppen van thoracale en lumbale doornuitsteeksels.
Ligamentum nuchae|Craniale voortzetting van supraspinale band naar achterhoofd.
Ligamenta intertransversaria|Banden tussen opeenvolgende dwarsuitsteeksels.
Discus intervertebralis|Vezelkraakbeenschijf tussen wervellichamen.
Anulus fibrosus|Vezelige buitenring van tussenwervelschijf.
Nucleus pulposus|Geleiachtige kern van tussenwervelschijf.
Fovea costalis processus transversi|Gewrichtsvlak voor ribknobbel op borstwervel.
Sinus transversus|Veneuze hersensinussen die horizontaal naar de sinus sigmoideus lopen.
Sinus sigmoideus|S-vormige veneuze sinus die overgaat in de interne halsvene.
Plexus lumbalis|Zenuwvlecht uit vooral L1–L4, met variabele bijdrage van T12.
Nervus iliohypogastricus|Bovenste lumbale plexustak naar buikwand.
Nervus ilioinguinalis|Lumbale zenuw naar liesregio en onderste buikwand.
Nervus genitofemoralis|Lumbale zenuw die op psoas major afdaalt.
Nervus cutaneus femoris lateralis|Sensibele zenuw naar de laterale dij.
Nervus femoralis|Grote lumbale zenuw naar voorste bovenbeen.
Nervus obturatorius|Lumbale zenuw die door het obturatorkanaal naar de mediale dij gaat.
Truncus lumbosacralis|Verbinding van L4–L5 naar het sacrale plexusdeel.
Radix posterior nervi spinalis|Sensibele wortel van een ruggenmergsegment.
Radix anterior nervi spinalis|Motorische wortel van een ruggenmergsegment.
Ganglion spinale|Cellichamen van sensibele neuronen in de achterwortel.
Cornu anterius|Voorhoorn van de grijze stof met somatomotorische neuronen.
Cornu posterius|Achterhoorn van de grijze stof voor sensorische verwerking.
Cornu laterale|Laterale grijze-stofhoorn die vooral in thoracolumbale segmenten sympathische neuronen bevat.
Ramus dorsalis|Gemengde achtertak van een spinale zenuw.
Ramus ventralis|Gemengde voortak van een spinale zenuw.
Ramus communicans albus|Bevat vooral gemyeliniseerde preganglionaire sympathische vezels.
Ramus communicans griseus|Bevat vooral ongemyeliniseerde postganglionaire sympathische vezels.
Medulla spinalis|Centrale zenuwstructuur in het wervelkanaal.
Substantia grisea|Centraal gelegen ruggenmergweefsel met veel neuronen en synapsen.
Substantia alba|Perifeer gelegen bundels van zenuwvezels in het ruggenmerg.
Canalis centralis|Klein kanaal in de centrale grijze stof van het ruggenmerg.
Vertebra thoracica|Borstwervel met gewrichtsvlakken voor ribben.
Corpus vertebrae|Voorste gewichtdragende deel van een wervel.
Arcus vertebrae|Achterste wervelboog rond het wervelgat.
Processus spinosus|Dorsaal uitsteeksel voor spier- en ligamentaanhechtingen.
Processus transversus|Lateraal uitsteeksel van de wervelboog.
Processus articularis superior|Bovenste gewrichtsuitsteeksel van een wervel.
Processus articularis inferior|Onderste gewrichtsuitsteeksel van een wervel.
Foramen vertebrale|Opening tussen lichaam en boog die deel vormt van het wervelkanaal.
Fovea costalis superior|Bovenste ribgewrichtsvlak op het lichaam van een thoracale wervel.
Fovea costalis inferior|Onderste ribgewrichtsvlak op het lichaam van een thoracale wervel.
Musculus coracobrachialis|Spier van coracoïd naar humerus; anteversie en adductie, n. musculocutaneus.
Musculus pectoralis major|Grote borstspier; adductie en endorotatie, nn. pectorales.
Nervus gluteus inferior|Zenuw naar gluteus maximus.
Arteria tibialis anterior|Slagader die voorbij het enkelgewricht overgaat in a. dorsalis pedis.
Arteria dorsalis pedis|Dorsale voetslagader, voortzetting van a. tibialis anterior.
Extremitas sternalis|Mediaal uiteinde van de clavicula.|Clavicula
Ligamentum coracoacromiale|Band tussen coracoïd en acromion vormt het schouderdak.
Ramus meningeus nervi spinalis|Terugkerende sensibele tak naar wervelkanaal en meningen.
Nervi splanchnici|Viscerale zenuwen voor autonome en viscerosensibele geleiding.
`
