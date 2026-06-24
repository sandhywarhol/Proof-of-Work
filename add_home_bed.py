import json
import uuid

def make_enc(loc, npc, open_en, open_id, choices):
    c_list = []
    for c in choices:
        c_list.append({
            "text": {"en": c[0], "id": c[1]},
            "response": {"en": c[2], "id": c[3]},
            "consequences": c[4]
        })
    return {
        "id": f"enc_homebed_{uuid.uuid4().hex[:8]}",
        "locationId": loc,
        "npcId": npc,
        "triggerChance": 0.45,
        "opening": {"en": open_en, "id": open_id},
        "choices": c_list
    }

new_encounters = [
    # HOME ENCOUNTERS
    make_enc("loc_home", "npc_partner", 
             "You've been staring at that screen all day. I made some coffee, come sit with me for a bit?", 
             "Kamu dari tadi natap layar terus. Aku udah bikin kopi nih, duduk sini bentar yuk?", 
             [
                 ("Thanks, I really needed this.", "Makasih, aku butuh banget ini.", "Anytime. Just don't forget to take a breather.", "Sama-sama. Jangan lupa tarik napas sesekali.", {"energy": 10, "stress": -10, "reputation": 2}),
                 ("I can't right now, I'm busy.", "Nggak bisa sekarang, lagi sibuk banget.", "Fine. But I'm drinking your cup if it gets cold.", "Yaudah. Tapi kopimu aku minum ya kalau sampai dingin.", {"energy": -5, "reputation": -1})
             ]),
    make_enc("loc_home", "npc_partner", 
             "Hey, the electric bill came in today. It's a bit higher than usual because you leave your PC running all night.", 
             "Hei, tagihan listrik hari ini keluar. Agak lebih mahal dari biasanya gara-gara kamu nyalain PC semalaman.", 
             [
                 ("I'll cover the difference, sorry.", "Biar aku yang bayar lebihannya, maaf ya.", "It's fine, just try to turn it off when you're done.", "Nggak apa-apa, lain kali dimatiin aja kalau udah selesai.", {"money": -20, "stress": -5, "reputation": 2}),
                 ("It's an investment for my work!", "Itu kan investasi buat kerajaanku!", "Whatever you say. Just don't complain if we can't eat out this week.", "Terserah kamu deh. Tapi jangan ngeluh kalau minggu ini kita nggak bisa makan di luar.", {"stress": 5, "reputation": -2})
             ]),
    make_enc("loc_home", "npc_partner", 
             "I was thinking we could order some takeout tonight? I'm too lazy to cook.", 
             "Gimana kalau malam ini kita pesen makan dari luar aja? Aku lagi males masak nih.", 
             [
                 ("Sure, let's get something nice.", "Boleh, ayo kita pesen yang enak.", "Yay! I'll pick the place.", "Hore! Biar aku yang pilih tempatnya ya.", {"money": -30, "energy": 15, "stress": -10, "reputation": 3}),
                 ("Let's just eat instant noodles.", "Kita makan mie instan aja deh.", "Ugh, again? Fine.", "Duh, lagi? Yaudah deh.", {"energy": 5, "stress": 2, "reputation": -1})
             ]),
    make_enc("loc_home", "npc_partner", 
             "How was work today? Did that Boss of yours do anything crazy again?", 
             "Gimana kerjaan hari ini? Boss kamu itu bikin ulah aneh-aneh lagi nggak?", 
             [
                 ("You have no idea.", "Kamu nggak akan nyangka.", "Oh? Spill the tea! Come sit on the couch.", "Oh ya? Sini cerita! Duduk di sofa.", {"energy": 5, "stress": -15, "reputation": 2}),
                 ("I don't want to talk about work.", "Aku lagi nggak mau ngomongin kerjaan.", "Okay, okay. Leave it at the door.", "Oke, oke. Tinggalin beban kerjanya di luar aja.", {"stress": -5})
             ]),
    make_enc("loc_home", "npc_partner", 
             "I bought a new outfit today! What do you think?", 
             "Aku baru beli baju baru hari ini! Menurutmu gimana?", 
             [
                 ("You look absolutely stunning.", "Kamu kelihatan luar biasa cantik.", "Aww, you always know what to say.", "Aww, kamu selalu tau aja cara bikin seneng.", {"stress": -5, "reputation": 3}),
                 ("How much did that cost?", "Berapa harganya itu?", "Why do you always ruin the mood?", "Kenapa sih kamu selalu ngerusak suasana?", {"stress": 5, "reputation": -3})
             ]),

    # BED ENCOUNTERS (Romantis & Nakal)
    make_enc("loc_bed", "npc_partner", 
             "Are you planning to bring that laptop into bed, or are you going to pay attention to me?", 
             "Kamu niat bawa laptop itu ke kasur, atau kamu mau mulai perhatiin aku?", 
             [
                 ("Putting it away right now.", "Langsung aku tutup sekarang.", "Good boy. Now come closer.", "Anak pintar. Sini deketan.", {"energy": -10, "stress": -20, "reputation": 5}),
                 ("Just give me five more minutes.", "Kasih aku lima menit lagi aja.", "You said that an hour ago. I'm going to sleep.", "Kamu bilang gitu satu jam yang lalu. Udah ah aku mau tidur.", {"stress": 10, "reputation": -3})
             ]),
    make_enc("loc_bed", "npc_partner", 
             "It's so cold tonight... maybe we can find a way to warm each other up?", 
             "Malam ini dingin banget ya... mungkin kita bisa cari cara biar badannya panas?", 
             [
                 ("I know exactly what to do.", "Aku tau persis harus ngapain.", "Show me then... don't hold back.", "Tunjukin dong... jangan ditahan-tahan.", {"energy": -15, "stress": -25, "reputation": 5}),
                 ("I'll get an extra blanket.", "Aku ambilin selimut tambahan ya.", "Are you seriously that dense?", "Kamu beneran sepolos itu atau gimana sih?", {"stress": 5, "reputation": -2})
             ]),
    make_enc("loc_bed", "npc_partner", 
             "I bought something new today. Want to see what I'm wearing under the covers?", 
             "Aku abis beli sesuatu yang baru hari ini. Mau lihat nggak aku pake apa di balik selimut ini?", 
             [
                 ("You know I can never say no to you.", "Kamu tau aku nggak pernah bisa nolak kamu.", "Let's see if you can keep up tonight.", "Coba kita lihat apa kamu bisa ngimbangin aku malam ini.", {"energy": -20, "stress": -30, "reputation": 6}),
                 ("I'm exhausted from work.", "Aku capek banget habis kerja.", "Your loss. I'll just wear my pajamas then.", "Kamu yang rugi. Aku ganti piyama aja kalau gitu.", {"energy": 10, "reputation": -3})
             ]),
    make_enc("loc_bed", "npc_partner", 
             "You've been so stressed lately. Turn around, let me massage those tense shoulders...", 
             "Kamu akhir-akhir ini kelihatan stres banget. Balik badan gih, biar aku pijitin bahu kamu yang tegang itu...", 
             [
                 ("That feels amazing. Thank you.", "Enak banget... makasih ya.", "Relax. Let my hands do the work. We have all night.", "Santai aja. Biar tanganku yang kerja. Kita punya waktu semalaman kok.", {"energy": 15, "stress": -20, "reputation": 3}),
                 ("Ah, not there, that hurts.", "Aduh, jangan di situ, sakit.", "Sorry! You are really wound up tightly.", "Sori! Badan kamu kaku banget sih.", {"stress": -5})
             ]),
    make_enc("loc_bed", "npc_partner", 
             "Stop looking at the ceiling. Look at me... do you prefer looking at spreadsheets, or me?", 
             "Berhenti ngeliatin langit-langit kamar. Liatin aku... kamu lebih suka ngeliatin data di layar, atau ngeliatin aku?", 
             [
                 ("I prefer looking at you, always.", "Aku lebih milih natap kamu, selalu.", "Prove it. Put your hands right here.", "Buktikan. Taruh tangan kamu di sini.", {"energy": -15, "stress": -25, "reputation": 5}),
                 ("Spreadsheets pay the bills.", "Data di layar yang bayar tagihan kita.", "Wow. Romantic as a rock.", "Wah. Sumpah romantis banget deh kamu, kayak batu.", {"stress": 10, "reputation": -5})
             ]),
    make_enc("loc_bed", "npc_partner", 
             "You smell so good right out of the shower... it's making me distracted.", 
             "Wangi kamu enak banget habis mandi... bikin aku jadi nggak fokus.", 
             [
                 ("Want to be distracted together?", "Mau nggak fokus bareng-bareng?", "I thought you'd never ask.", "Dari tadi nunggu kamu bilang gitu.", {"energy": -10, "stress": -20, "reputation": 4}),
                 ("It's just my regular soap.", "Ini cuma sabun biasa kok.", "You really don't know how to take a hint, do you?", "Kamu emang nggak paham kode ya?", {"stress": 5, "reputation": -2})
             ])
]

with open('src/data/location-encounters.json', 'r', encoding='utf-8') as f:
    encounters = json.load(f)

encounters.extend(new_encounters)

with open('src/data/location-encounters.json', 'w', encoding='utf-8') as f:
    json.dump(encounters, f, indent=2, ensure_ascii=False)

print(f"Added {len(new_encounters)} new encounters!")
