-- Migration: Create public.exercise_translation table with RLS and bilingual PL/EN seed for all 73 exercises
-- Covers: i18n-pl-en Phase 3

CREATE TABLE IF NOT EXISTS public.exercise_translation (
  exercise_id uuid NOT NULL REFERENCES public.exercise(id) ON DELETE CASCADE,
  locale text NOT NULL CHECK (locale ~ '^[a-z]{2}$'),
  name text NOT NULL,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (exercise_id, locale)
);

-- Enable Row Level Security
ALTER TABLE public.exercise_translation ENABLE ROW LEVEL SECURITY;

-- Granular read-only policy for authenticated users
DROP POLICY IF EXISTS "Allow read access for authenticated users" ON public.exercise_translation;
CREATE POLICY "Allow read access for authenticated users"
ON public.exercise_translation
FOR SELECT
TO authenticated
USING (true);

-- Explicit privileges: deny anon, grant read-only SELECT to authenticated
REVOKE ALL ON public.exercise_translation FROM anon;
REVOKE ALL ON public.exercise_translation FROM authenticated;
GRANT SELECT ON public.exercise_translation TO authenticated;

-- Idempotent Polish ('pl') backfill directly from public.exercise
INSERT INTO public.exercise_translation (exercise_id, locale, name, description)
SELECT id, 'pl', name, description
FROM public.exercise
ON CONFLICT (exercise_id, locale) DO UPDATE
SET name = EXCLUDED.name,
    description = EXCLUDED.description;

-- Idempotent English ('en') seed for all 73 surviving exercises
INSERT INTO public.exercise_translation (exercise_id, locale, name, description)
SELECT e.id, 'en', v.name_en, v.description_en
FROM (
  VALUES
    -- Batch 1: Core 25 exercises (20260802110000_add_exercise_image_and_seed.sql)
    (
      'Skłony głowy',
      'Neck nods',
      'Sit tall with relaxed shoulders. Slowly lower your chin toward your chest, hold for 2 seconds, and return to neutral. Repeat smoothly 8-10 times.'
    ),
    (
      'Krążenia ramion',
      'Shoulder rolls',
      'Sit tall with arms resting loosely at your sides. Make 8 slow shoulder rolls backward, then 8 forward, moving smoothly through a full range of motion.'
    ),
    (
      'Rozciąganie nadgarstków',
      'Wrist flexor stretch',
      'Extend your right arm forward with your palm facing up. Use your other hand to gently pull the fingers downward toward you. Hold for 20 seconds, then switch sides.'
    ),
    (
      'Reguła 20-20-20',
      '20-20-20 eye rule',
      'Look away from your screen and focus on an object about 6 meters (20 feet) away, such as a window or hallway wall, for 20 seconds while blinking naturally.'
    ),
    (
      'Cofanie brody',
      'Chin tuck',
      'Sit upright looking straight ahead. Glide your chin straight back to make a gentle double chin without tilting your head up or down. Hold 5 seconds, release, and repeat 8 times.'
    ),
    (
      'Rozciąganie boku szyi',
      'Upper trap stretch',
      'Sit tall. Reach your right hand over your head to your left ear and gently tilt your head right while your left arm hangs heavy. Hold for 20 seconds, then switch sides.'
    ),
    (
      'Rozciąganie szyi w skos',
      'Levator scapulae stretch',
      'Sit upright, turn your head about 45 degrees right, and look down toward your right armpit. Gently guide the back of your head downward for 20 seconds, then switch sides.'
    ),
    (
      'Wyprost piersiowy w krześle',
      'Thoracic extension on chair',
      'Sit in a chair with a mid-back rest. Clasp your hands behind your head with elbows wide, gently arch your upper back over the backrest, hold 5 seconds, and repeat 5 times.'
    ),
    (
      'Łuk i koci grzbiet siedząc',
      'Seated arch and round',
      'Sit tall with hands on your knees. Inhale to arch your back and lift your chest; exhale to round your spine and tuck your chin. Flow smoothly through 8 slow cycles.'
    ),
    (
      'Skręt kręgosłupa siedząc',
      'Seated spinal twist',
      'Sit upright with feet flat on the floor. Place your right hand on your left knee and your left hand behind you on the chair. Twist gently left, hold 15 seconds, and switch sides.'
    ),
    (
      'Skłon boczny stojąc',
      'Standing side bend',
      'Stand tall with feet hip-width apart. Clasp your hands overhead and lean gently to the right to stretch your left side. Hold 10 seconds, switch sides, and repeat twice per side.'
    ),
    (
      'Mobilizacja nerwu nadgarstka',
      'Median nerve glide',
      'Extend your right arm out to the side, palm up. Gently bend your wrist back while tilting your head left. Hold 3 seconds, return, and repeat 8 times per side; stop if tingling occurs.'
    ),
    (
      'Gimnastyka ścięgien palców',
      'Finger tendon glide',
      'Hold your hand open with fingers straight. Curl into a hook fist, then a full fist, then open your fingers straight again. Perform 10 smooth cycles with each hand.'
    ),
    (
      'Zakrywanie oczu dłońmi',
      'Eye palming',
      'Rub your palms together briskly for 5 seconds to warm them. Cup them gently over closed eyes without pressing on your eyeballs, and breathe calmly in the dark for 30 seconds.'
    ),
    (
      'Przerzucanie wzroku blisko-daleko',
      'Near-far eye shifts',
      'Hold your thumb at arm''s length in front of you. Focus on your thumb for 3 seconds, then shift your gaze to an object 5+ meters away for 3 seconds. Repeat 8 times.'
    ),
    (
      'Pozycja czwórki siedząc',
      'Seated figure-4 stretch',
      'Sit upright and rest your right ankle across your left knee, letting the right knee open outward. Hinge forward with a flat back until you feel a glute stretch. Hold 30 seconds per side.'
    ),
    (
      'Przyciąganie kolan siedząc',
      'Seated knee hugs',
      'Sit near the front of your chair with a tall spine. Hold beneath your right knee with both hands and draw it gently toward your chest for 15 seconds to ease your lower back, then switch legs.'
    ),
    (
      'Krążenia i zginanie stóp',
      'Ankle pumps and circles',
      'Sit tall and lift your right foot off the floor. Point and flex your foot 10 times like pressing a pedal, then draw 5 slow ankle circles in each direction. Switch feet.'
    ),
    (
      'Oddech kwadratowy 4-4-4-4',
      'Box breathing',
      'Sit upright with hands resting on your thighs and eyes soft or closed. Inhale through your nose for 4 seconds, hold 4 seconds, exhale 4 seconds, and pause 4 seconds. Repeat 5 steady cycles.'
    ),
    (
      'Oddech przeponowy',
      'Diaphragmatic breathing',
      'Sit comfortably with one hand on your chest and one on your belly. Inhale slowly through your nose so your belly rises while your chest stays calm, then exhale gently. Take 8 slow breaths.'
    ),
    (
      'Ściąganie łopatek',
      'Shoulder blade squeeze',
      'Sit or stand tall with relaxed arms. Squeeze your shoulder blades together and slightly down as if holding a pencil between them. Hold 5 seconds, release, and repeat 10 times.'
    ),
    (
      'Anioły przy ścianie',
      'Wall angels',
      'Stand with your back, hips, and head against a wall, feet 15 cm forward. Place elbows and backs of hands on the wall, slowly slide your arms overhead keeping contact, and lower. Repeat 8 times.'
    ),
    (
      'Otwarcie klatki w futrynie',
      'Doorway pec stretch',
      'Stand in an open doorway with forearms resting on the frame at shoulder height. Step one foot gently forward until you feel an open stretch across your chest and front shoulders. Hold 30 seconds.'
    ),
    (
      'Stretch zginaczy bioder stojąc',
      'Standing hip flexor stretch',
      'Step into a gentle split stance with your right leg back and left knee bent. Keep your torso tall, tuck your pelvis slightly, and squeeze your right glute to stretch the front hip. Hold 30 seconds per side.'
    ),
    (
      'Marsz w miejscu z wspięciami',
      'March in place with calf raises',
      'Stand tall and march in place for 30 seconds, lifting each knee toward hip height. Follow with 15 slow calf raises onto the balls of your feet while breathing steadily.'
    ),

    -- Batch 2: M8 expansion (10 exercises, 20260802143000_seed_more_exercises.sql)
    (
      'Masaż skroni',
      'Temple massage',
      'Close your eyes and use the pads of your index and middle fingers to massage your temples in small, gentle circles. Keep your jaw soft and take slow, relaxing breaths.'
    ),
    (
      'Szybkie mruganie',
      'Rapid blinking',
      'Blink quickly and lightly for 15 seconds without squinting or tensing your face. Then close your eyes gently and let them rest in darkness for another 15 seconds.'
    ),
    (
      'Wodzenie wzrokiem po ósemce',
      'Figure-8 eye tracking',
      'Imagine a large horizontal figure-8 (infinity symbol) about 3 meters ahead. Slowly trace its outline with your eyes 5 times in one direction, then 5 times in the other.'
    ),
    (
      'Ogniskowanie na kciuku',
      'Thumb focus pull',
      'Extend one arm forward with your thumb up. Keep your eyes locked on the thumb as you slowly draw it toward your nose until it begins to blur, then smoothly extend it back out.'
    ),
    (
      'Rozluźnianie powiek',
      'Eyelid squeeze and release',
      'Gently squeeze your eyelids shut for 3 seconds, then open your eyes as wide as comfortable for 3 seconds while keeping your forehead relaxed. Repeat smoothly 5 times.'
    ),
    (
      'Rozciąganie karku w dół',
      'Forward neck stretch',
      'Interlace your fingers behind the back of your head, not your neck. Gently guide your head downward to bring your chin toward your chest without forcing. Hold for 20 seconds.'
    ),
    (
      'Rozciąganie boku szyi z rotacją',
      'Rotated side neck stretch',
      'Turn your head 45 degrees to the right. Use your right hand to gently guide your head downward as you look toward your right armpit. Hold for 15 seconds, then switch sides.'
    ),
    (
      'Lekki masaż karku',
      'Gentle neck self-massage',
      'Use both hands to softly knead the muscles along the back of your neck and upper shoulders, working slowly downward from the base of your skull toward your shoulders.'
    ),
    (
      'Przeginanie miednicy siedząc',
      'Seated pelvic tilts',
      'Sit tall on your chair with feet flat on the floor. Gently tuck your pelvis under to round your lower back, then rock it forward into a light arch. Alternate smoothly at an easy pace.'
    ),
    (
      'Rozciąganie mięśnia gruszkowatego w krześle',
      'Chair piriformis stretch',
      'Rest your right ankle over your left knee. Keeping your spine tall, hinge gently forward from the hips until you feel a deep stretch in your right glute. Hold steadily, then switch legs.'
    ),

    -- Batch 3: Expanded catalog (38 exercises, 20260910220000_expand_exercise_catalog_x2.sql)
    (
      'Pozycja gołębia na krześle (Figure-4)',
      'Seated pigeon pose (Figure-4)',
      'Sit tall near the edge of your chair and place your right ankle over your left thigh just above the knee. Inhale and hinge forward with a straight back; avoid rounding or pressing on the knee.'
    ),
    (
      'Izometryczne spinanie pośladków',
      'Isometric glute squeezes',
      'While seated or standing, squeeze your glute muscles firmly and hold the contraction for 5-8 seconds without holding your breath. Slowly release and repeat 8 times.'
    ),
    (
      'Wypady przy biurku',
      'Desk-supported lunges',
      'Stand behind your desk with hands resting on it for balance. Step one foot back and lower your hips until your front knee bends near 90 degrees. Breathe evenly, return upright, and switch legs.'
    ),
    (
      'Siedzący motyl',
      'Seated butterfly stretch',
      'Sit comfortably on your chair, bring the soles or inner edges of your feet together, and let your knees relax outward to gently open your hips and inner thighs after long sitting.'
    ),
    (
      'Przysiad asystowany biurkiem',
      'Desk-assisted squat',
      'Hold the edge of your desk for support, push your hips back, and slowly lower into a comfortable squat with a tall spine. Drive up through your heels to boost lower-body circulation.'
    ),
    (
      'Odwodzenie biodra stojąc',
      'Standing hip abduction',
      'Stand beside your chair for support. Keeping your torso upright, slowly lift one straight leg about 30 cm out to the side while engaging your outer glute, then lower with control. Switch sides.'
    ),
    (
      'Rozciąganie pasma biodrowo-piszczelowego',
      'Standing IT band stretch',
      'Stand tall and cross your right leg behind your left. Reach your right arm overhead and lean gently to the left until you feel a stretch along your outer right hip and thigh. Switch sides.'
    ),
    (
      'Krążenia biodrami na piłce lub krześle',
      'Seated hip circles',
      'Sit upright with your feet planted wide. Initiate slow, smooth circles from your pelvis and hips, tracing several full rotations in one direction before reversing.'
    ),
    (
      'Marsz w miejscu z wysokim kolanem',
      'High-knee march in place',
      'Stand up and march steadily in place, lifting each knee slightly past hip height with an upright posture to wake up your hip flexors and activate your glutes.'
    ),
    (
      'Stojące kopnięcia w tył',
      'Standing glute kickbacks',
      'Rest your hands lightly on your desk. Slowly extend one straight leg behind you, squeezing your glute at the top without arching your lower back. Lower smoothly and repeat on both sides.'
    ),
    (
      'Siedzące unoszenie kolana',
      'Seated knee lifts',
      'Sit tall on your chair with core engaged. Lift your bent knees together a few centimeters off the seat, hold for 5 seconds while breathing steadily, then lower with control.'
    ),
    (
      'Aktywacja mięśnia gruszkowatego',
      'Piriformis twist stretch',
      'Seated tall, cross your right leg over your left thigh. Gently twist your torso right while hugging your right knee toward your left shoulder with your left arm to release deep hip tension.'
    ),
    (
      'Rozciąganie nadgarstków modlitewne (Prayer Stretch)',
      'Prayer wrist stretch',
      'Press your palms together in front of your chest in a prayer position. Keeping your forearms level, slowly lower your hands toward your waist until you feel a gentle forearm stretch.'
    ),
    (
      'Odwrotne modlitewne rozciąganie',
      'Reverse prayer wrist stretch',
      'Bring the backs of your hands together in front of your chest and gently lower your elbows to stretch the tops of your wrists and counter prolonged typing. Hold and breathe deeply.'
    ),
    (
      'Poślizg nerwu łokciowego (Ulnar Glide)',
      'Ulnar nerve glide',
      'Raise one arm to the side with your elbow bent 90 degrees, make an OK sign with thumb and index finger, and gently tilt your wrist back like holding a small tray. Move smoothly without forcing.'
    ),
    (
      'Otrzepywanie dłoni z wody',
      'Hand and wrist shake-out',
      'Completely relax your hands and wrists, then shake them briskly in all directions for 30 seconds as if flicking water droplets off your fingers to release stiffness.'
    ),
    (
      'Rozkładanie wachlarza palców',
      'Finger fan spread',
      'Close both hands into firm fists for 3 seconds, then quickly open and spread all your fingers as wide and straight as possible. Repeat smoothly for 10 repetitions.'
    ),
    (
      'Krążenia w ósemki nadgarstkami',
      'Wrist figure-8 rolls',
      'Interlace your fingers loosely in front of you and trace smooth horizontal figure-8s with your wrists to lubricate the joints after extended mouse and keyboard work.'
    ),
    (
      'Masaż kłębu kciuka (Thenar Massage)',
      'Thumb pad massage (Thenar release)',
      'Use your left thumb to apply steady, gentle circular pressure into the fleshy base of your right thumb to release mouse and phone tension, then switch hands.'
    ),
    (
      'Biurowe pompki na palcach',
      'Desk finger presses',
      'Place your fingertips gently on the edge of your desk and shift a small amount of weight into them while keeping fingers long and controlled to strengthen hand tendons.'
    ),
    (
      'Przeprosty McKenziego na stojąco',
      'Standing McKenzie back extension',
      'Stand tall and support your lower back with both hands just above your glutes. Gently lean back within a comfortable range, lifting your gaze slightly to counter prolonged sitting.'
    ),
    (
      'Dekompresja na krześle',
      'Chair push-up decompression',
      'Place your hands firmly on your armrests or chair seat edges and press down to lift your hips slightly off the seat, letting your lower spine gently decompress for a few seconds.'
    ),
    (
      'Zegar miednicy na siedząco',
      'Seated pelvic clock tilts',
      'Sit tall and move only your pelvis: gently tuck your tailbone under to flatten your lower back, then tilt forward into a soft arch, exploring smooth, small pelvic tilts.'
    ),
    (
      'Podparty opad w przód',
      'Desk-supported forward fold',
      'Rest both hands firmly on your desk, step back a couple of paces, and hinge at your hips until your torso is roughly parallel to the floor with a long, flat back to lengthen your spine.'
    ),
    (
      'Siedzące sięganie w bok (Lat Reach)',
      'Seated side lat reach',
      'Sit firmly grounded in your chair. Reach your right arm overhead and lean smoothly to the left, lengthening from your right hip through your ribs and armpit. Switch sides.'
    ),
    (
      'Skręt kręgosłupa z założoną nogą',
      'Cross-legged seated spinal twist',
      'Sit upright with your right leg crossed over your left. Place your left hand on your right knee and gently rotate your torso right, looking over your shoulder. Breathe deeply for 30 seconds per side.'
    ),
    (
      'Zwolnienie podpotyliczne',
      'Suboccipital neck release',
      'Interlace your hands at the base of your skull just above your neck. Gently press your head back into your hands with light resistance to relax tense muscles supporting screen posture.'
    ),
    (
      'Sięganie uchem do barku (Ear-to-Shoulder)',
      'Ear-to-shoulder neck stretch',
      'Slowly lower your left ear toward your left shoulder while reaching your right fingertips gently toward the floor to deepen the stretch along the right side of your neck. Hold 30 seconds per side.'
    ),
    (
      'Izometryczna stabilizacja szyi',
      'Isometric neck stabilization',
      'Place your palm against your forehead and gently press your head and hand into each other with zero movement for 5 seconds. Repeat lightly against the back and both sides of your head.'
    ),
    (
      'Retrakcja szyjna z palcem',
      'Finger-guided cervical retraction',
      'Rest one index finger lightly on your chin. Glide your head straight backward away from your finger to create a gentle double chin, hold 3 seconds, and relax.'
    ),
    (
      'Spojrzenie przez ramię',
      'Over-the-shoulder neck turns',
      'Sit tall with relaxed shoulders. Slowly turn your head to look as far over your left shoulder as comfortable without rotating your torso, return to center, and repeat to the right.'
    ),
    (
      'Rozszerzenie klatki ze splotem',
      'Clasped-hands chest opener',
      'Clasp your hands behind your back and straighten your elbows. Draw your shoulder blades down and together while gently lifting your chest to counter rounded desk posture.'
    ),
    (
      'Z pozycji W do Y',
      'Seated W-to-Y arm raises',
      'Lift your bent arms into a W shape with shoulder blades squeezed together. Exhale to reach your arms up and out into a Y, then inhale to pull smoothly back down into a W.'
    ),
    (
      'Opadnięcie w dół w biurku (Puppy Sink)',
      'Desk puppy shoulder stretch',
      'Sit slightly back from your desk, place your hands together on the desk edge, and gently let your chest and head sink between your arms toward the floor to open your shoulders.'
    ),
    (
      'Rozciąganie naramiennego (Cross-body)',
      'Cross-body shoulder stretch',
      'Bring one straight arm across your chest just below shoulder height. Use your opposite hand to gently draw the arm closer near the elbow while keeping the stretched shoulder relaxed down.'
    ),
    (
      'Uścisk brwi i ulga (Brow Pinch)',
      'Eyebrow pinch tension release',
      'Use your thumbs and index fingers to gently pinch and press along your eyebrows, working slowly outward from the bridge of your nose to melt forehead and eye strain.'
    ),
    (
      'Zegar kształtów oczami',
      'Eye clock tracking',
      'Keep your head completely still and picture a large clock face in front of you. Shift your gaze to 12 o''clock, then smoothly trace around every hour on the dial with steady control.'
    ),
    (
      'Oddech przywspółczulny (4-7-8)',
      '4-7-8 calming breath',
      'Inhale quietly through your nose for a count of 4, hold your breath gently for a count of 7, then exhale smoothly through your mouth for a count of 8. Complete 4 unhurried cycles.'
    )
) AS v(pl_name, name_en, description_en)
JOIN public.exercise e ON e.name = v.pl_name
ON CONFLICT (exercise_id, locale) DO UPDATE
SET name = EXCLUDED.name,
    description = EXCLUDED.description;

-- Atomic post-seed integrity guard: fail and roll back if any exercise lacks a PL or EN translation
DO $$
DECLARE
  exercise_count integer;
  pl_count integer;
  en_count integer;
  missing_en_count integer;
  missing_names text;
BEGIN
  SELECT COUNT(*) INTO exercise_count FROM public.exercise;
  SELECT COUNT(*) INTO pl_count FROM public.exercise_translation WHERE locale = 'pl';
  SELECT COUNT(*) INTO en_count FROM public.exercise_translation WHERE locale = 'en';
  SELECT COUNT(*), string_agg(e.name, ', ' ORDER BY e.name)
    INTO missing_en_count, missing_names
  FROM public.exercise e
  LEFT JOIN public.exercise_translation t
    ON t.exercise_id = e.id AND t.locale = 'en'
  WHERE t.exercise_id IS NULL;

  IF missing_en_count > 0 THEN
    RAISE EXCEPTION 'Missing English translations for % exercise(s): %', missing_en_count, missing_names;
  END IF;

  IF pl_count <> exercise_count OR en_count <> exercise_count THEN
    RAISE EXCEPTION 'Translation count mismatch: exercise=%, pl=%, en=%', exercise_count, pl_count, en_count;
  END IF;
END $$;

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
