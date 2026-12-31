# Vesalio · Studeren met het model

## Een korte oefenronde

1. Open Labs en kies Beeldstations. Kies een systeem en eventueel een regio.
2. Kies Beeldkaarten. Benoem de gemarkeerde structuur in het Latijn of Nederlands en draai de afbeelding om een ander aanzicht te oefenen.
3. Bij een praktijktoets verschijnt het overzicht pas na de laatste vraag. De antwoorden worden vergeleken met de beschikbare namen en synoniemen. Een correcte variant kan ontbreken.
4. Herhaal gemiste vragen of open een structuur in het model. De nummering hoort bij het station. Er zijn geen ruimtelijke examenpinnen.
5. Tekenen gebruikt de aanwijzer van het apparaat. Bij een nieuw aanzicht of een andere vraag verdwijnt de tekening.

## Werkruimtes

Kies eerst een structuur in het model. Open Labs → Werkruimtes en geef de weergave een naam. Opgeslagen camera, lagen en selectie zijn lokaal en modelgebonden. De QR-code deelt uitsluitend de geselecteerde structuur via de publieke website. De QR-code wordt lokaal gemaakt met qrcode-generator van Kazuhiko Arase (MIT).

## Voortgang

Gebruik het studieoverzicht om een reservekopie op te slaan. Het JSON-bestand bevat ook studienotities. Importeer het op een ander toestel om studiegegevens samen te voegen. Het apparaat bewaart bestaande notities bij een conflict. Dit is een handmatige overdracht. Werkruimtes en 3D-modellen zitten niet in dit bestand. Voor een leesbaar rapport kies je Afdrukken / PDF en daarna de PDF-optie van het toestel indien beschikbaar.

## Doorsneden en zenuwkaarten

Koppel een reeks met hoogtegegevens aan de viewer. Kies een doorsnede met de schuifregelaar of stapknoppen. Verschillende datasets zijn alleen in hoogte gekoppeld. Ze tonen geen exacte registratie van dezelfde persoon. Zenuwkaarten gebruiken gedocumenteerde relaties uit de meegeleverde dataset. Ontbrekende of ongeverifieerde koppelingen zijn mogelijk.

## Ontwikkeling

De webbuild loopt via `node scripts/web-prepare.mjs`. De pagina-generator gebruikt bestaande anatomische records. Vrije modelbestanden blijven onder hun eigen licenties vallen. De studiekaarten gebruiken de actieve WebGL-scène. Nieuwe content vereist een passende licentie, herkomst en inhoudelijke beoordeling. Gebruik de app uitsluitend voor onderwijs.
