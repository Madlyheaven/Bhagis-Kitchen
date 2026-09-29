-- Migration: 0003_customer_stories
-- Creates the customer_stories table for general testimonials
-- and seeds all existing hardcoded stories as pre-approved.

CREATE TABLE IF NOT EXISTS customer_stories (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL,
  location   TEXT    NOT NULL,
  text       TEXT    NOT NULL,
  rating     INTEGER NOT NULL DEFAULT 5,
  is_approved INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS customer_stories_approved_idx    ON customer_stories (is_approved);
CREATE INDEX IF NOT EXISTS customer_stories_created_at_idx  ON customer_stories (created_at);

-- ── Seed: Shelf Collection stories (from Testimonials.tsx) ───────────────────
INSERT INTO customer_stories (name, location, text, rating, is_approved) VALUES
  ('Abhisheak Yathirajula', 'Nadergul, Hyderabad', 'I am lucky to find Bhagi''s Kitchen at its beginning, Ordered Gongura Pickle, and it was amazing.', 5, 1),
  ('Gowtham Veerapalli', 'Adibatla, Hyderabad', 'As a parting gift to my friends and colleagues, I gifted Bhagi''s Kitchen DRY FRUIT LADDUS and they loved it.', 5, 1),
  ('TCS LBG Team', 'Adibatla, Hyderabad', 'Be it any event in our office, we always order from here and never have we ever disappointed once. Always top-notch food packed with love.', 5, 1),
  ('Roja', 'Vizag', 'Ma babu kosam ani KUNAFA Chocolate order chesanu. He loved it so much. Will order again for sure.', 5, 1),
  ('Deva Mandalla', 'Kakinada', 'Bhagi is our colleague and she is very nice person. Her food is also very nice. We ordered Chicken Pickle & Kunafa bites. They are really tasty.', 5, 1),
  ('Vanitha Kumari', 'Madhapur, Hyderabad', 'I love Bhagi''s Kunafa chocolate. She gifted me once from then I am addicted to it. I have ordered it like 10 times now.', 5, 1),
  ('Balaji Bheemavarapu', 'Adibatla, Hyderabad', 'DRY FRUIT LADDU is a must try here. Naa favourite item from here. Most affordable prices, bayata market lo konali ante chala expensive untayi.', 5, 1),
  ('Haritha', 'Gachibowli, Hyderabad', 'I was skeptical about herbal mixes, but the Slim N D-Tox is surprisingly delicious and very soothing after a long day. Na weight ni balance cheyyadaniki chala help avthundi.', 5, 1),
  ('Aditya Kuna', 'Gachibowli, Hyderabad', 'My daughter loved all the chocolates. Bhagi''s Kitchen customization choosi shock ayyamu because ma papa ekkuva spice ni handle cheyyaledhu ani chepthe, chinna pillalu kooda handle chese style of pickle chesi icharu. Really love her dedication.', 5, 1),
  ('Ganeswara Reddy', 'Chennai', 'We saw her reels. Chicken Gongura pickle order chesamu, my wife finished it in 2 days. Tooooo goooood. Choclates adhiripoyay Bhaagi...', 5, 1),
  ('Anusha Veeramreddy', 'Vanasthalipuram, Hyderabad', 'Asalu Cauliflower pickle untadi ani kooda theliyadhu naaku. But when I tried it, I was shocked. It was so good. Maa order tho paatu complimentaries kooda vachaai...we love her hospitality.', 5, 1),
  ('Sravani', 'Hyderabad', 'Fake give aways emo anukuni participate chesanu. But she visited our house and handed over our product. Chala manchi ammai. Chicken pickle chala bagundi.', 5, 1),
  ('Manjunath Gowda', 'Bangalore', 'Hair oils vaadi vaadi nammakam poindi. But this Onion Hair oil is magical. Hair fall is reduced to 80%!', 5, 1),
  ('Rajasekhar Reddy', 'Nellore', 'Bayata dorike Prawns Pickle la full oil and gravy kakunda, Bhagi''s kitchen lo prawn pickle lo prawns chala unnai and they are big size. Must try.', 5, 1),
  ('Venkata Ramana', 'Nellore', 'Memu order chesina 3-4 days lo ne parcel recieve ayipothundi and fresh items untayi. Really liked the fast delivery.', 5, 1),
  ('Satya', 'Guntur', 'I love Bhagi''s Kitchen Sunnundaluuuuuuuuuuu! Full ghee...fresh smell. Chaala bagunnai. I have ordered 3 Kgs till now.', 5, 1),
  ('Keertahana', 'Hyderabad', 'Very professional and high quality. They delivered 10kgs of Dry Fruit laddu for my engagement party in my office in just 1 day notice. Everyone loved it.', 5, 1),
  ('Priya', 'Bangalore', 'Price-quantity ratio is very good. I ordered dry fruit snacks for my kids and they loved it. Will order again.', 5, 1);

-- ── Seed: Pulavs & Curries stories (from FoodTestimonials.tsx) ───────────────────
INSERT INTO customer_stories (name, location, text, rating, is_approved) VALUES
  ('Priya S.', 'Adibatla, Hyderabad', 'The Ghee Roast Chicken Fry is absolutely divine! Ordered for lunch and it arrived piping hot. The portions are incredibly generous.', 5, 1),
  ('Ravi K.', 'Nagole, Hyderabad', 'Special Chicken Pulav is my family''s weekly staple. The rice is always perfectly cooked and the flavours remind me of home.', 5, 1),
  ('Arjun M.', 'Balapur, Hyderabad', 'Karivepaku Chicken Fry is the best thing I''ve tasted in Hyderabad. Ordered it 6 times already and never disappointed.', 5, 1),
  ('Sunita R.', 'Dilsukhnagar, Hyderabad', 'Ordered the Mutton Combo for a family dinner. Everyone loved it! Delivery was on time and food was piping hot.', 5, 1),
  ('Deepika V.', 'Badangpet, Hyderabad', 'Gongura Chicken Curry is out of this world. The tanginess of gongura with the spice level is just perfect. 10/10!', 5, 1),
  ('Kiran B.', 'Champapet, Hyderabad', 'I ordered the Kaju Prawns Fry for a get-together and it was the star of the evening. Everyone kept asking where I ordered from!', 5, 1),
  ('Naveen T.', 'Adibatla, Hyderabad', 'The Bagara Rice + Chicken Curry combo is the best value meal I''ve found. Huge portions, great taste, prompt delivery.', 5, 1),
  ('Lakshmi P.', 'Koti, Hyderabad', 'Fresh, hot, and tastes just like home cooking. The packaging is great too — everything arrived perfectly.', 5, 1);
