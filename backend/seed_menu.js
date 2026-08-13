const mongoose = require('mongoose');
const XLSX = require('xlsx');
const path = require('path');
const connectDB = require('./db');
const Dish = require('./models/Dish');

const menuItems = [
  // --- MOMOS ---
  { name: 'Veg Fried Momos', price: 100, category: 'Momos' },
  { name: 'Chilli Momos', price: 130, category: 'Momos' },
  { name: 'Kurkure Momos', price: 140, category: 'Momos' },
  { name: 'Tandoori Momos', price: 140, category: 'Momos' },
  { name: 'Makhani Momos', price: 140, category: 'Momos' },
  { name: 'Sweet Corn Cheese Fried Momos', price: 140, category: 'Momos' },

  // --- BURGERS & SNACKS ---
  { name: 'Aloo Tikki Burger', price: 50, category: 'Burgers & Snacks' },
  { name: 'Veg Tikki Burger', price: 55, category: 'Burgers & Snacks' },
  { name: 'Cheese Slice Burger', price: 65, category: 'Burgers & Snacks' },
  { name: 'Chilli Tikki Burger', price: 70, category: 'Burgers & Snacks' },
  { name: 'Paneer Burger', price: 80, category: 'Burgers & Snacks' },
  { name: 'French Fries', price: 90, category: 'Burgers & Snacks' },
  { name: 'Peri-Peri Fries', price: 100, category: 'Burgers & Snacks' },
  { name: 'Loaded Fries', price: 120, category: 'Burgers & Snacks' },

  // --- SANDWICHES ---
  { name: 'Veg Sandwich', price: 70, category: 'Sandwiches' },
  { name: 'Veg Cheese Sandwich', price: 90, category: 'Sandwiches' },
  { name: 'Grilled Cheese Sandwich', price: 100, category: 'Sandwiches' },
  { name: 'Paneer Tikka Sandwich', price: 140, category: 'Sandwiches' },
  { name: 'Club Sandwich', price: 150, category: 'Sandwiches' },

  // --- ROLLS ---
  { name: 'Veg Roll', price: 100, category: 'Rolls' },
  { name: 'Spring Roll', price: 120, category: 'Rolls' },
  { name: 'Paneer Roll', price: 120, category: 'Rolls' },
  { name: 'Paneer Makhani Roll', price: 140, category: 'Rolls' },
  { name: 'Tandoori Paneer Roll', price: 180, category: 'Rolls' },

  // --- MAGGIE AND PASTA ---
  { name: 'Plain Maggi', price: 80, category: 'Maggie & Pasta' },
  { name: 'Veg Maggi', price: 100, category: 'Maggie & Pasta' },
  { name: 'Cheese Maggi', price: 120, category: 'Maggie & Pasta' },
  { name: 'Red Sauce Pasta', price: 120, category: 'Maggie & Pasta' },
  { name: 'White Sauce Pasta', price: 130, category: 'Maggie & Pasta' },
  { name: 'Pink Sauce Pasta', price: 140, category: 'Maggie & Pasta' },

  // --- CHINESE STARTERS ---
  { name: 'Chilli Potato', price: 120, category: 'Chinese Starters' },
  { name: 'Veg Manchurian (Dry)', price: 120, category: 'Chinese Starters' },
  { name: 'Chilli Garlic Potato', price: 130, category: 'Chinese Starters' },
  { name: 'Honey Chilli Potato', price: 130, category: 'Chinese Starters' },
  { name: 'Veg Manchurian (Gravy)', price: 130, category: 'Chinese Starters' },
  { name: 'Chilli Paneer (Dry)', price: 140, category: 'Chinese Starters' },
  { name: 'Crispy American Corn', price: 150, category: 'Chinese Starters' },
  { name: 'Paneer 65', price: 160, category: 'Chinese Starters' },
  { name: 'Chilli Paneer (Gravy)', price: 160, category: 'Chinese Starters' },

  // --- CHINESE MAIN COURSE ---
  { name: 'Veg Chowmein', price: 120, category: 'Chinese Main Course' },
  { name: 'Hakka Noodles', price: 130, category: 'Chinese Main Course' },
  { name: 'Chilli Garlic Noodles', price: 150, category: 'Chinese Main Course' },
  { name: 'Fried Rice', price: 130, category: 'Chinese Main Course' },
  { name: 'Schezwan Rice', price: 140, category: 'Chinese Main Course' },
  { name: 'Paneer Chowmein', price: 140, category: 'Chinese Main Course' },
  { name: 'Paneer Fried Rice', price: 150, category: 'Chinese Main Course' },
  { name: 'Mushroom Rice', price: 160, category: 'Chinese Main Course' },

  // --- TANDOOR SPECIALS ---
  { name: 'Paneer Tikka', price: 240, category: 'Tandoor Specials' },
  { name: 'Achari Paneer Tikka', price: 260, category: 'Tandoor Specials' },
  { name: 'Malai Paneer Tikka', price: 270, category: 'Tandoor Specials' },
  { name: 'Hara Bhara Kabab', price: 180, category: 'Tandoor Specials' },
  { name: 'Beetroot Kabab', price: 190, category: 'Tandoor Specials' },
  { name: 'Dahi Kabab', price: 220, category: 'Tandoor Specials' },
  { name: 'Dahi Ke Shole', price: 240, category: 'Tandoor Specials' },
  { name: 'Tandoori Stuffed Aloo', price: 180, category: 'Tandoor Specials' },
  { name: 'Tandoori Stuffed Mushroom', price: 220, category: 'Tandoor Specials' },
  { name: 'Tandoori Soya Chaap', price: 220, category: 'Tandoor Specials' },
  { name: 'Achari Tandoori Soya Chaap', price: 240, category: 'Tandoor Specials' },
  { name: 'Tandoori Malai Chaap', price: 250, category: 'Tandoor Specials' },

  // --- SOUTH INDIAN ---
  { name: 'Plain Dosa', price: 70, category: 'South Indian' },
  { name: 'Masala Dosa', price: 90, category: 'South Indian' },
  { name: 'Rava Dosa', price: 100, category: 'South Indian' },
  { name: 'Mysore Dosa', price: 120, category: 'South Indian' },
  { name: 'Cheese Dosa', price: 130, category: 'South Indian' },
  { name: 'Paneer Dosa', price: 130, category: 'South Indian' },
  { name: 'Makhani Dosa', price: 140, category: 'South Indian' },
  { name: 'Idli Sambar', price: 60, category: 'South Indian' },
  { name: 'Uttapam (Onion)', price: 90, category: 'South Indian' },
  { name: 'Uttapam (Tomato)', price: 90, category: 'South Indian' },
  { name: 'Uttapam (Mix)', price: 110, category: 'South Indian' },
  { name: 'Cheese Uttapam', price: 120, category: 'South Indian' },

  // --- PIZZA ---
  { name: 'Margherita Pizza (Small)', price: 140, category: 'Pizza' },
  { name: 'Margherita Pizza (Medium)', price: 220, category: 'Pizza' },
  { name: 'Cheese Pizza (Small)', price: 170, category: 'Pizza' },
  { name: 'Cheese Pizza (Medium)', price: 250, category: 'Pizza' },
  { name: 'Veggie Delight Pizza (Small)', price: 190, category: 'Pizza' },
  { name: 'Veggie Delight Pizza (Medium)', price: 270, category: 'Pizza' },
  { name: 'Farm Fresh Pizza (Small)', price: 210, category: 'Pizza' },
  { name: 'Farm Fresh Pizza (Medium)', price: 290, category: 'Pizza' },
  { name: 'Corn & Cheese Pizza (Small)', price: 220, category: 'Pizza' },
  { name: 'Corn & Cheese Pizza (Medium)', price: 300, category: 'Pizza' },
  { name: 'Spicy Veg Pizza (Small)', price: 220, category: 'Pizza' },
  { name: 'Spicy Veg Pizza (Medium)', price: 300, category: 'Pizza' },
  { name: 'Mushroom Cheese Pizza (Small)', price: 230, category: 'Pizza' },
  { name: 'Mushroom Cheese Pizza (Medium)', price: 310, category: 'Pizza' },
  { name: 'Paneer Tikka / Takatak Pizza (Small)', price: 240, category: 'Pizza' },
  { name: 'Paneer Tikka / Takatak Pizza (Medium)', price: 330, category: 'Pizza' },
  { name: 'Makhani Paneer Pizza (Small)', price: 250, category: 'Pizza' },
  { name: 'Makhani Paneer Pizza (Medium)', price: 340, category: 'Pizza' },
  { name: 'Cheese Burst Pizza (Small)', price: 260, category: 'Pizza' },
  { name: 'Cheese Burst Pizza (Medium)', price: 360, category: 'Pizza' },

  // --- BEVERAGES ---
  { name: 'Lemon Soda', price: 60, category: 'Beverages' },
  { name: 'Cold Coffee', price: 80, category: 'Beverages' },
  { name: 'Vanilla / Strawberry / Banana Shake', price: 100, category: 'Beverages' },
  { name: 'Cold Coffee with Ice Cream', price: 110, category: 'Beverages' },
  { name: 'Chocolate Shake', price: 110, category: 'Beverages' },

  // --- RAITA & BEVERAGES (MAIN COURSE) ---
  { name: 'Masala Chhach', price: 20, category: 'Raita' },
  { name: 'Plain Dahi (Half)', price: 50, category: 'Raita' },
  { name: 'Plain Dahi (Full)', price: 80, category: 'Raita' },
  { name: 'Sweet Dahi (Half)', price: 55, category: 'Raita' },
  { name: 'Sweet Dahi (Full)', price: 90, category: 'Raita' },
  { name: 'Bundi Raita (Half)', price: 60, category: 'Raita' },
  { name: 'Bundi Raita (Full)', price: 100, category: 'Raita' },
  { name: 'Veg Raita (Half)', price: 70, category: 'Raita' },
  { name: 'Veg Raita (Full)', price: 120, category: 'Raita' },
  { name: 'Aloo Raita (Half)', price: 60, category: 'Raita' },
  { name: 'Aloo Raita (Full)', price: 100, category: 'Raita' },
  { name: 'Masala Raita (Half)', price: 70, category: 'Raita' },
  { name: 'Masala Raita (Full)', price: 120, category: 'Raita' },
  { name: 'Lassi', price: 55, category: 'Raita' },

  // --- RICE / PULAO ---
  { name: 'Plain Rice (Half)', price: 70, category: 'Rice & Pulao' },
  { name: 'Plain Rice (Full)', price: 120, category: 'Rice & Pulao' },
  { name: 'Jeera Rice (Half)', price: 80, category: 'Rice & Pulao' },
  { name: 'Jeera Rice (Full)', price: 140, category: 'Rice & Pulao' },
  { name: 'Mutter Pulao (Half)', price: 90, category: 'Rice & Pulao' },
  { name: 'Mutter Pulao (Full)', price: 160, category: 'Rice & Pulao' },
  { name: 'Veg Pulao (Half)', price: 100, category: 'Rice & Pulao' },
  { name: 'Veg Pulao (Full)', price: 180, category: 'Rice & Pulao' },
  { name: 'Paneer Pulao (Half)', price: 110, category: 'Rice & Pulao' },
  { name: 'Paneer Pulao (Full)', price: 200, category: 'Rice & Pulao' },
  { name: 'Kaju Pulao (Half)', price: 120, category: 'Rice & Pulao' },
  { name: 'Kaju Pulao (Full)', price: 220, category: 'Rice & Pulao' },
  { name: 'Kaju Paneer Pulao (Half)', price: 130, category: 'Rice & Pulao' },
  { name: 'Kaju Paneer Pulao (Full)', price: 240, category: 'Rice & Pulao' },

  // --- PAPAD & SALAD ---
  { name: 'Papad', price: 15, category: 'Papad & Salad' },
  { name: 'Masala Papad', price: 40, category: 'Papad & Salad' },
  { name: 'Onion/Green/Tamatar Salad', price: 30, category: 'Papad & Salad' },
  { name: 'Amul Quarter Butter', price: 20, category: 'Papad & Salad' },
  { name: 'Mineral Water 1LTR', price: 20, category: 'Papad & Salad' },
  { name: 'Mirchi Fry', price: 50, category: 'Papad & Salad' },

  // --- BREADS ---
  { name: 'Tawa Roti (Butter/Sada)', price: 12, category: 'Breads' },
  { name: 'Tandoori Roti', price: 14, category: 'Breads' },
  { name: 'Tandoori Butter Roti', price: 17, category: 'Breads' },
  { name: 'Gehu Aata Tandoori Roti', price: 20, category: 'Breads' },
  { name: 'Gehu Aata Tandoori Roti Butter', price: 23, category: 'Breads' },
  { name: 'Gehu Aata Aloo Pyaj Paratha', price: 70, category: 'Breads' },
  { name: 'Gehu Aata Paneer Paratha', price: 90, category: 'Breads' },
  { name: 'Gehu Aata Lachha Paratha', price: 60, category: 'Breads' },
  { name: 'Gehu Aata Garlic Roti', price: 50, category: 'Breads' },
  { name: 'Lachha Paratha', price: 50, category: 'Breads' },
  { name: 'Butter Naan', price: 60, category: 'Breads' },
  { name: 'Stuff Naan', price: 80, category: 'Breads' },
  { name: 'Aloo Pyaj Paratha', price: 60, category: 'Breads' },
  { name: 'Paneer Paratha', price: 80, category: 'Breads' },
  { name: 'Garlic Naan', price: 90, category: 'Breads' },
  { name: 'Missi Roti', price: 60, category: 'Breads' },

  // --- THALI & DESSERT ---
  { name: 'Thali (Paneer Sabji, Dal, Chawal, Bundi Raita, 4 Tawa or 2 Tandoori)', price: 200, category: 'Thali & Desserts' },
  { name: 'Kulfi (Kesar / Malai / Paan / Gulkand)', price: 50, category: 'Thali & Desserts' },

  // --- VEGETABLES MAIN COURSE ---
  { name: 'Dal Plain (Half)', price: 70, category: 'Vegetables Main Course' },
  { name: 'Dal Plain (Full)', price: 120, category: 'Vegetables Main Course' },
  { name: 'Dal Fry (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Dal Fry (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Dal Tadka (Half)', price: 100, category: 'Vegetables Main Course' },
  { name: 'Dal Tadka (Full)', price: 180, category: 'Vegetables Main Course' },
  { name: 'Dal Makkhan (Half)', price: 110, category: 'Vegetables Main Course' },
  { name: 'Dal Makkhan (Full)', price: 200, category: 'Vegetables Main Course' },
  { name: 'Dal Makhani (Half)', price: 120, category: 'Vegetables Main Course' },
  { name: 'Dal Makhani (Full)', price: 220, category: 'Vegetables Main Course' },
  { name: 'Dal Jeera (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Dal Jeera (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Dal Palak (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Dal Palak (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Dahi Fry (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Dahi Fry (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Besan Gatta (Half)', price: 100, category: 'Vegetables Main Course' },
  { name: 'Besan Gatta (Full)', price: 180, category: 'Vegetables Main Course' },
  { name: 'Aloo Mutter (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Aloo Mutter (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Aloo Jeera (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Aloo Jeera (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Aloo Chola (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Aloo Chola (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Aloo Palak (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Aloo Palak (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Aloo Fry (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Aloo Fry (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Aloo Pyaj (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Aloo Pyaj (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Aloo Tamatar (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Aloo Tamatar (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Palak Tamatar (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Palak Tamatar (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Shimla Mirch Aloo (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Shimla Mirch Aloo (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Bhindi (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Bhindi (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Karela (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Karela (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Baingan Masala (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Baingan Masala (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Baingan Bharta (Half)', price: 100, category: 'Vegetables Main Course' },
  { name: 'Baingan Bharta (Full)', price: 180, category: 'Vegetables Main Course' },
  { name: 'Aloo Gobhi (Half)', price: 100, category: 'Vegetables Main Course' },
  { name: 'Aloo Gobhi (Full)', price: 180, category: 'Vegetables Main Course' },
  { name: 'Gajar Mutter (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Gajar Mutter (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Sev Tamatar (Half)', price: 100, category: 'Vegetables Main Course' },
  { name: 'Sev Tamatar (Full)', price: 180, category: 'Vegetables Main Course' },
  { name: 'Sev Bhaji (Half)', price: 120, category: 'Vegetables Main Course' },
  { name: 'Sev Bhaji (Full)', price: 220, category: 'Vegetables Main Course' },
  { name: 'Lahsun Chutney (Half)', price: 90, category: 'Vegetables Main Course' },
  { name: 'Lahsun Chutney (Full)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Matar Mushroom (Half)', price: 120, category: 'Vegetables Main Course' },
  { name: 'Matar Mushroom (Full)', price: 220, category: 'Vegetables Main Course' },
  { name: 'Palak Mushroom (Half)', price: 120, category: 'Vegetables Main Course' },
  { name: 'Palak Mushroom (Full)', price: 220, category: 'Vegetables Main Course' },
  { name: 'Palak Paneer (Half)', price: 120, category: 'Vegetables Main Course' },
  { name: 'Palak Paneer (Full)', price: 220, category: 'Vegetables Main Course' },
  { name: 'Chola Paneer (Half)', price: 110, category: 'Vegetables Main Course' },
  { name: 'Chola Paneer (Full)', price: 200, category: 'Vegetables Main Course' },
  { name: 'Pyaj Paneer (Half)', price: 110, category: 'Vegetables Main Course' },
  { name: 'Pyaj Paneer (Full)', price: 200, category: 'Vegetables Main Course' },
  { name: 'Aloo Paneer (Half)', price: 110, category: 'Vegetables Main Course' },
  { name: 'Aloo Paneer (Full)', price: 200, category: 'Vegetables Main Course' },
  { name: 'Matar Paneer (Half)', price: 120, category: 'Vegetables Main Course' },
  { name: 'Matar Paneer (Full)', price: 220, category: 'Vegetables Main Course' },
  { name: 'Khoya Paneer (Half)', price: 130, category: 'Vegetables Main Course' },
  { name: 'Khoya Paneer (Full)', price: 240, category: 'Vegetables Main Course' },
  { name: 'Shahi Paneer (Half)', price: 130, category: 'Vegetables Main Course' },
  { name: 'Shahi Paneer (Full)', price: 240, category: 'Vegetables Main Course' },
  { name: 'Chana Masala (Half)', price: 130, category: 'Vegetables Main Course' },
  { name: 'Chana Masala (Full)', price: 240, category: 'Vegetables Main Course' },
  { name: 'Tamatar Masala (Half)', price: 120, category: 'Vegetables Main Course' },
  { name: 'Tamatar Masala (Full)', price: 220, category: 'Vegetables Main Course' },
  { name: 'Gatta Masala (Half)', price: 130, category: 'Vegetables Main Course' },
  { name: 'Gatta Masala (Full)', price: 240, category: 'Vegetables Main Course' },
  { name: 'Matar Masala (Half)', price: 120, category: 'Vegetables Main Course' },
  { name: 'Matar Masala (Full)', price: 220, category: 'Vegetables Main Course' },
  { name: 'Dum Aloo (Half)', price: 120, category: 'Vegetables Main Course' },
  { name: 'Dum Aloo (Full)', price: 220, category: 'Vegetables Main Course' },
  { name: 'Mix Vegetable (Half)', price: 130, category: 'Vegetables Main Course' },
  { name: 'Mix Vegetable (Full)', price: 240, category: 'Vegetables Main Course' },
  { name: 'Paneer Mushroom (Half)', price: 140, category: 'Vegetables Main Course' },
  { name: 'Paneer Mushroom (Full)', price: 260, category: 'Vegetables Main Course' },
  { name: 'Khoya Mutter Paneer (Half)', price: 140, category: 'Vegetables Main Course' },
  { name: 'Khoya Mutter Paneer (Full)', price: 260, category: 'Vegetables Main Course' },
  { name: 'Malai Kofta (Half)', price: 140, category: 'Vegetables Main Course' },
  { name: 'Malai Kofta (Full)', price: 260, category: 'Vegetables Main Course' },
  { name: 'Kadhai Paneer (Half)', price: 150, category: 'Vegetables Main Course' },
  { name: 'Kadhai Paneer (Full)', price: 280, category: 'Vegetables Main Course' },
  { name: 'Butter Paneer Masala (Half)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Butter Paneer Masala (Full)', price: 300, category: 'Vegetables Main Course' },
  { name: 'Mushroom Masala (Half)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Mushroom Masala (Full)', price: 300, category: 'Vegetables Main Course' },
  { name: 'Paneer Bhurji (Half)', price: 160, category: 'Vegetables Main Course' },
  { name: 'Paneer Bhurji (Full)', price: 300, category: 'Vegetables Main Course' },
  { name: 'Paneer Tikka Masala (Half)', price: 150, category: 'Vegetables Main Course' },
  { name: 'Paneer Tikka Masala (Full)', price: 280, category: 'Vegetables Main Course' },
  { name: 'Paneer Lababdar (Half)', price: 150, category: 'Vegetables Main Course' },
  { name: 'Paneer Lababdar (Full)', price: 280, category: 'Vegetables Main Course' },
  { name: 'Paneer Tikkaram (Half)', price: 140, category: 'Vegetables Main Course' },
  { name: 'Paneer Tikkaram (Full)', price: 260, category: 'Vegetables Main Course' },
  { name: 'Paneer Khurchan (Half)', price: 140, category: 'Vegetables Main Course' },
  { name: 'Paneer Khurchan (Full)', price: 260, category: 'Vegetables Main Course' },
  { name: 'Paneer Angara (Half)', price: 140, category: 'Vegetables Main Course' },
  { name: 'Paneer Angara (Full)', price: 260, category: 'Vegetables Main Course' },
  { name: 'Paneer Takatak (Half)', price: 140, category: 'Vegetables Main Course' },
  { name: 'Paneer Takatak (Full)', price: 260, category: 'Vegetables Main Course' },
  { name: 'Kaju Kari (Half)', price: 170, category: 'Vegetables Main Course' },
  { name: 'Kaju Kari (Full)', price: 320, category: 'Vegetables Main Course' },
  { name: 'Kaju Paneer (Half)', price: 180, category: 'Vegetables Main Course' },
  { name: 'Kaju Paneer (Full)', price: 340, category: 'Vegetables Main Course' },

  // --- JAIN VEGETABLES ---
  { name: 'Jain Dal Makkhan (Half)', price: 110, category: 'Jain Vegetables' },
  { name: 'Jain Dal Makkhan (Full)', price: 200, category: 'Jain Vegetables' },
  { name: 'Jain Dal Makhani (Half)', price: 120, category: 'Jain Vegetables' },
  { name: 'Jain Dal Makhani (Full)', price: 220, category: 'Jain Vegetables' },
  { name: 'Jain Dal Fry (Half)', price: 90, category: 'Jain Vegetables' },
  { name: 'Jain Dal Fry (Full)', price: 160, category: 'Jain Vegetables' },
  { name: 'Jain Dal Palak (Half)', price: 90, category: 'Jain Vegetables' },
  { name: 'Jain Dal Palak (Full)', price: 160, category: 'Jain Vegetables' },
  { name: 'Jain Aloo Jeera (Half)', price: 90, category: 'Jain Vegetables' },
  { name: 'Jain Aloo Jeera (Full)', price: 160, category: 'Jain Vegetables' },
  { name: 'Jain Aloo Palak (Half)', price: 90, category: 'Jain Vegetables' },
  { name: 'Jain Aloo Palak (Full)', price: 160, category: 'Jain Vegetables' },
  { name: 'Jain Palak Tamatar (Half)', price: 90, category: 'Jain Vegetables' },
  { name: 'Jain Palak Tamatar (Full)', price: 160, category: 'Jain Vegetables' },
  { name: 'Jain Palak Mushroom (Half)', price: 120, category: 'Jain Vegetables' },
  { name: 'Jain Palak Mushroom (Full)', price: 220, category: 'Jain Vegetables' },
  { name: 'Jain Palak Paneer (Half)', price: 120, category: 'Jain Vegetables' },
  { name: 'Jain Palak Paneer (Full)', price: 220, category: 'Jain Vegetables' }
];

async function seedData() {
  try {
    // 1. Create Excel file on Desktop
    console.log('Generating Excel file...');
    const excelRows = [
      ['S.No', 'Category', 'Dish Name', 'Price (₹)', 'Status']
    ];

    menuItems.forEach((item, index) => {
      excelRows.push([index + 1, item.category, item.name, item.price, 'Active']);
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(excelRows);
    
    // Set column widths
    ws['!cols'] = [
      { wch: 6 },
      { wch: 25 },
      { wch: 45 },
      { wch: 12 },
      { wch: 10 }
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'Menu Master');
    
    const desktopPath = path.join(process.env.USERPROFILE || 'C:\\Users\\ADMIN', 'Desktop', 'Ganesh_Bhojanalay_Menu_Master.xlsx');
    XLSX.writeFile(wb, desktopPath);
    console.log(`✅ Excel Master created successfully at: ${desktopPath}`);

    // 2. Connect DB & Populate Dishes
    console.log('Connecting to MongoDB Atlas...');
    await connectDB();

    console.log('Clearing old dish entries and inserting new menu dishes...');
    await Dish.deleteMany({});
    const inserted = await Dish.insertMany(menuItems.map(m => ({ ...m, active: true })));

    console.log(`🎉 Successfully seeded ${inserted.length} dishes into MongoDB Atlas!`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Error during seeding:', err);
    process.exit(1);
  }
}

seedData();
