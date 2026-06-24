import json
import uuid

def make_enc(npc, open_en, open_id, choices):
    c_list = []
    for c in choices:
        c_list.append({
            "text": {"en": c[0], "id": c[1]},
            "response": {"en": c[2], "id": c[3]},
            "consequences": c[4]
        })
    return {
        "id": f"enc_gossip_{uuid.uuid4().hex[:8]}",
        "locationId": "loc_workspace",
        "npcId": npc,
        "triggerChance": 0.4,
        "opening": {"en": open_en, "id": open_id},
        "choices": c_list
    }

new_encounters = [
    # Boss's Wife Gossip
    make_enc("npc_coworker_cute", 
             "Hey... did you see who the Boss's wife brought to the lobby today? Looked like a college kid!", 
             "Hei... kamu lihat nggak siapa yang dibawa istri Boss ke lobi hari ini? Keliatannya masih anak kuliahan deh!", 
             [
                 ("Really? A young guy?", "Serius? Berondong?", "Yeah! I swear she has a new 'assistant' every month. Crazy.", "Iya! Sumpah tiap bulan 'asisten' barunya ganti terus. Gila ya.", {"energy": -2, "stress": -5, "reputation": 1}),
                 ("None of my business.", "Bukan urusanku.", "You're no fun. But maybe it's safer that way.", "Kamu nggak seru deh. Tapi ya mungkin lebih aman gitu sih.", {"energy": -1})
             ]),
    make_enc("npc_coworker_princess", 
             "Omg, the Boss's wife's new bag... totally funded by her husband, but she uses it to impress young guys at the club.", 
             "Astaga, tas baru istri Boss itu... pasti dibayarin suaminya, tapi malah dipake buat pamer ke berondong di klub.", 
             [
                 ("How do you know that?", "Kok kamu bisa tau?", "My friend saw her last weekend! She was completely ignoring her husband.", "Temenku lihat dia akhir pekan kemaren! Dia bener-bener nyuekin suaminya.", {"stress": -5, "reputation": 2}),
                 ("Better pretend we don't know.", "Mending pura-pura nggak tau aja.", "True, she can fire us anytime.", "Bener juga, dia bisa mecat kita kapan aja.", {"energy": -2})
             ]),
    make_enc("npc_cw1", 
             "I feel bad for the Boss sometimes. His wife is clearly spending his money on those young fitness trainers.", 
             "Kadang kasihan juga sama Boss. Istrinya jelas-jelas ngabisin duitnya buat bayarin berondong pelatih gym.", 
             [
                 ("He probably knows.", "Dia pasti tau kok.", "Maybe they have an arrangement. Rich people are weird.", "Mungkin mereka udah ada kesepakatan. Orang kaya memang aneh.", {"stress": -3, "reputation": 1}),
                 ("Don't gossip so loud!", "Jangan gosip keras-keras!", "Right, right. Sorry.", "Eh iya, sori sori.", {"stress": 2})
             ]),
             
    # Boss's women gossip
    make_enc("npc_security", 
             "Just between us... the Boss came in late last night with another woman. Not his wife.", 
             "Cuma antara kita aja ya... Boss semalem dateng telat bawa perempuan lain. Bukan istrinya.", 
             [
                 ("Again? Wow.", "Lagi? Wah parah.", "Yeah, I had to pretend I didn't see anything. Keep it quiet.", "Iya, aku harus pura-pura nggak lihat. Rahasiain ya.", {"stress": -2, "reputation": 2}),
                 ("I didn't hear anything.", "Aku nggak denger apa-apa.", "Smart move.", "Pilihan cerdas.", {"energy": 0})
             ]),
    make_enc("npc_office_boy", 
             "I had to clean the Boss's private office this morning. There was perfume everywhere, and it wasn't his wife's.", 
             "Tadi pagi aku bersihin ruangan pribadi Boss. Bau parfum cewek di mana-mana, dan itu bukan punya istrinya.", 
             [
                 ("That's wild.", "Gila bener.", "I just clean and keep my mouth shut. You should too.", "Aku sih cuma bersih-bersih dan tutup mulut. Kamu juga ya.", {"stress": -3, "reputation": 1}),
                 ("Did you find anything else?", "Nemuin barang lain nggak?", "Just some empty glasses. I didn't look too closely.", "Cuma gelas kosong. Aku nggak berani perhatiin detail.", {"energy": -2})
             ]),
    make_enc("npc_coworker_rebel", 
             "The Boss thinks he's so slick bringing these random 'consultants' into his office. We all know what's up.", 
             "Boss mikir dia pinter banget bawa 'konsultan' perempuan antah berantah ke ruangannya. Kita semua tau kali ada apa.", 
             [
                 ("They're not really consultants?", "Mereka bukan konsultan beneran?", "Please. They don't even bring laptops.", "Halah. Bawa laptop aja nggak.", {"stress": -4, "reputation": 2}),
                 ("Let him do whatever.", "Biarin aja dia ngapain kek.", "Typical. But it's fun to watch the drama.", "Biasa lah. Tapi seru aja nonton dramanya.", {"stress": -1})
             ]),

    # Boss's Wife Flirting
    make_enc("npc_boss_wife", 
             "Oh, hello there... you've been working so hard lately. You're much younger and sharper than my husband's usual staff.", 
             "Oh, halo... kamu kelihatan kerja keras banget akhir-akhir ini. Kamu jauh lebih muda dan tajam dibanding staf suamiku yang biasa.", 
             [
                 ("Thank you, ma'am.", "Terima kasih, Nyonya.", "Call me by my first name when he's not around, okay?", "Panggil nama panggilanku aja kalau dia lagi nggak ada, oke?", {"energy": -5, "stress": 5, "reputation": 3}),
                 ("Just doing my job.", "Cuma melakukan tugas saya.", "So professional... I like that.", "Sangat profesional... aku suka itu.", {"energy": -2, "reputation": 1})
             ]),
    make_enc("npc_boss_wife", 
             "I need someone to help me with some... private errands. Are you interested? I pay very well.", 
             "Aku butuh seseorang buat bantu... urusan pribadiku. Kamu tertarik? Aku bayar mahal loh.", 
             [
                 ("What kind of errands?", "Urusan seperti apa?", "Nothing too tiring... just keeping me company. Let me know.", "Nggak terlalu bikin capek kok... cuma nemenin aku aja. Kabarin ya.", {"money": 50, "energy": -10, "stress": 10}),
                 ("I'm too busy, sorry.", "Saya terlalu sibuk, maaf.", "Pity. You're missing out.", "Sayang banget. Kamu rugi loh.", {"reputation": -1})
             ]),

    # Boss being sketchy
    make_enc("npc_boss", 
             "If my wife drops by today, tell her I've been in meetings all morning. Understood?", 
             "Kalau istriku mampir hari ini, bilang ke dia aku lagi rapat dari pagi. Paham?", 
             [
                 ("Understood, sir.", "Paham, Pak.", "Good. There's a bonus in it for you if she doesn't ask questions.", "Bagus. Ada bonus buat kamu kalau dia nggak banyak tanya.", {"money": 100, "reputation": 2}),
                 ("I can't lie to her.", "Saya nggak bisa bohong ke dia.", "Excuse me? You want to keep your job or not?", "Apa? Kamu masih mau kerja di sini nggak?", {"stress": 15, "reputation": -5})
             ]),
    
    # General work complaints
    make_enc("npc_coworker_it", 
             "Another day, another server crash. The Boss refuses to upgrade our hardware because he spent the budget on his new car.", 
             "Hari baru, server jebol lagi. Boss nggak mau *upgrade* alat kita gara-gara budgetnya dipake buat beli mobil baru.", 
             [
                 ("That's so unfair.", "Nggak adil banget.", "Tell me about it. We just have to duct-tape this server again.", "Bener banget. Kita cuma bisa ngakalin server ini pake selotip lagi.", {"stress": -5, "reputation": 1}),
                 ("Can we complain?", "Bisa komplain nggak?", "To who? He owns the place.", "Ke siapa? Dia yang punya tempat ini.", {"energy": -2})
             ]),
    make_enc("npc_coworker_nerd", 
             "I've been calculating our project timelines, and mathematically, we are going to fail unless we sleep under our desks.", 
             "Aku baru aja ngitung *timeline* project kita, dan secara matematis kita bakal gagal total kecuali kalau kita tidur di bawah meja kerja.", 
             [
                 ("Don't say that...", "Jangan ngomong gitu...", "Numbers don't lie. Grab a sleeping bag.", "Angka nggak pernah bohong. Siapin aja kantong tidur.", {"stress": 5}),
                 ("Let's just do our best.", "Kita lakukan yang terbaik aja.", "I guess that's the only unquantifiable variable left.", "Itu satu-satunya variabel yang nggak bisa dihitung sih.", {"energy": -5, "reputation": 1})
             ]),
    make_enc("npc_cw2", 
             "Have you noticed the Client is getting incredibly demanding? They want the app finished by tomorrow!", 
             "Kamu sadar nggak sih Klien kita makin lama makin nuntut? Masa mereka mau aplikasinya kelar besok!", 
             [
                 ("Just ignore their emails.", "Cuekin aja emailnya.", "I wish I could. They CC'd the Boss.", "Pengennya gitu. Tapi mereka masukin Boss di CC.", {"stress": 2}),
                 ("We need to ask for an extension.", "Kita harus minta tambahan waktu.", "I tried, they threatened to pull the funding.", "Udah kucoba, mereka ngancem mau narik dananya.", {"stress": 5, "energy": -2})
             ]),
    make_enc("npc_client_fussy", 
             "This button is exactly two pixels off-center. Do I pay you people to give me crooked buttons?", 
             "Tombol ini meleset dua piksel dari tengah. Apa aku bayar kalian buat ngasih tombol yang miring begini?", 
             [
                 ("I'll fix it immediately.", "Akan segera saya perbaiki.", "See that you do. Time is money.", "Awas kalau nggak. Waktu adalah uang.", {"energy": -10, "stress": 10, "reputation": 2}),
                 ("It looks fine on my screen.", "Kelihatan pas kok di layarku.", "Are you calling me blind? Fix it!", "Kamu bilang aku buta? Benerin sekarang!", {"stress": 15, "reputation": -3})
             ]),
    make_enc("npc_coworker_handsome", 
             "The Boss's wife kept staring at me during the presentation... it was really uncomfortable.", 
             "Istri Boss ngeliatin aku terus pas aku lagi presentasi... bener-bener bikin risih.", 
             [
                 ("She definitely likes you.", "Dia jelas-jelas naksir kamu.", "That's exactly what I'm afraid of.", "Itu justru yang aku takutin.", {"stress": -2, "reputation": 2}),
                 ("You're just imagining it.", "Perasaanmu aja kali.", "I really hope so.", "Semoga aja bener.", {"energy": -1})
             ]),
    make_enc("npc_coworker_fierce", 
             "If the Boss brings one more 'assistant' in here with zero qualifications, I'm quitting.", 
             "Kalau Boss bawa satu lagi 'asisten' ke sini yang nggak punya keahlian apa-apa, aku bakal *resign*.", 
             [
                 ("We all feel the same.", "Kita semua ngerasain hal yang sama.", "At least we can suffer together.", "Seenggaknya kita bisa menderita bareng-bareng.", {"stress": -5, "reputation": 2}),
                 ("Just focus on your work.", "Fokus aja sama kerjaanmu.", "Easy for you to say.", "Gampang buat kamu ngomong gitu.", {"reputation": -2})
             ])
]

with open('src/data/location-encounters.json', 'r', encoding='utf-8') as f:
    encounters = json.load(f)

encounters.extend(new_encounters)

with open('src/data/location-encounters.json', 'w', encoding='utf-8') as f:
    json.dump(encounters, f, indent=2, ensure_ascii=False)

print(f"Added {len(new_encounters)} new encounters!")
