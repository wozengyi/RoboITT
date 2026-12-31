const roundTrials = {
 "stack_bowls_two": {
  "seed": 100021,
  "outcomes": "011",
  "same_instruction": false,
  "setting": "demo_randomized"
 },
 "stack_blocks_three": {
  "seed": 100015,
  "outcomes": "011",
  "same_instruction": true,
  "setting": "demo_clean"
 },
 "click_bell": {
  "seed": 100045,
  "outcomes": "011",
  "same_instruction": true,
  "setting": "demo_randomized"
 },
 "stamp_seal": {
  "seed": 100004,
  "outcomes": "001",
  "same_instruction": true,
  "setting": "demo_randomized"
 },
 "place_bread_skillet": {
  "seed": 100006,
  "outcomes": "001",
  "same_instruction": true,
  "setting": "demo_randomized"
 },
 "place_phone_stand": {
  "seed": 100030,
  "outcomes": "001",
  "same_instruction": true,
  "setting": "demo_randomized"
 },
 "handover_mic": {
  "seed": 100014,
  "outcomes": "001",
  "same_instruction": false,
  "setting": "demo_randomized"
 },
 "rotate_qrcode": {
  "seed": 100015,
  "outcomes": "011",
  "same_instruction": false,
  "setting": "demo_randomized"
 },
 "scan_object": {
  "seed": 100031,
  "outcomes": "011",
  "same_instruction": false,
  "setting": "demo_randomized"
 },
 "turn_switch": {
  "seed": 100034,
  "outcomes": "011",
  "same_instruction": false,
  "setting": "demo_randomized"
 },
 "place_bread_basket": {
  "seed": 100006,
  "outcomes": "001",
  "same_instruction": false,
  "setting": "demo_clean"
 },
 "hanging_mug": {
  "seed": 100055,
  "outcomes": "001",
  "same_instruction": false,
  "setting": "demo_clean"
 }
};
const repairCases = [
 {
  "id": "blocks",
  "label": "Sort blocks",
  "task": "blocks_ranking_rgb",
  "page": 17,
  "figure": 7,
  "boundary": 432,
  "problem": "The two arms block each other and the policy times out.",
  "rule": "Move the left arm clear before the right arm enters.",
  "result": "The expert finishes in 14.74 s.",
  "steps": [
   [
    "0.00 s",
    "Shared state",
    "Shared state"
   ],
   [
    "5.07 s",
    "Reaches over blue",
    "Left arm retreats"
   ],
   [
    "5.73 s",
    "Pushes green",
    "Right arm enters"
   ],
   [
    "9.80 s",
    "Stalls",
    "Places green"
   ],
   [
    "Outcome",
    "Timeout",
    "Done in 14.74 s"
   ]
  ]
 },
 {
  "id": "stapler",
  "label": "Place stapler",
  "task": "move_stapler_pad",
  "page": 17,
  "figure": 8,
  "boundary": 111,
  "problem": "The policy places the stapler, then lifts it off the mat.",
  "rule": "Keep the existing grasp and skip the second pickup.",
  "result": "The stapler stays on the mat after 7.82 s.",
  "steps": [
   [
    "0.00 s",
    "Holds stapler",
    "Holds stapler"
   ],
   [
    "1.00 s",
    "Lowers",
    "Lifts"
   ],
   [
    "2.65 s",
    "Hovers",
    "Releases"
   ],
   [
    "7.73 s",
    "On the mat",
    "On the mat"
   ],
   [
    "Outcome",
    "Off the mat",
    "Done in 7.82 s"
   ]
  ]
 },
 {
  "id": "cans",
  "label": "Pack cans",
  "task": "place_cans_plasticbox",
  "page": 18,
  "figure": 9,
  "boundary": 233,
  "problem": "The policy stalls with one can outside the box.",
  "rule": "Skip the can already in the box and pick up the remaining can.",
  "result": "Both cans are in the box after 16.31 s.",
  "steps": [
   [
    "0.00 s",
    "Second can outside",
    "First can in box"
   ],
   [
    "5.60 s",
    "Stalls",
    "Lifts second can"
   ],
   [
    "9.00 s",
    "Stalls",
    "Releases second can"
   ],
   [
    "9.40 s",
    "Second can outside",
    "Withdraws"
   ],
   [
    "Outcome",
    "Second can tilts outside",
    "Done in 16.31 s"
   ]
  ]
 }
];
const pairedResults = {
 "Clean": {
  "adjust_bottle": [
   99.0,
   98.0
  ],
  "beat_block_hammer": [
   88.0,
   98.0
  ],
  "blocks_ranking_rgb": [
   66.0,
   94.0
  ],
  "blocks_ranking_size": [
   42.0,
   48.0
  ],
  "click_alarmclock": [
   46.0,
   94.0
  ],
  "click_bell": [
   24.0,
   94.0
  ],
  "dump_bin_bigbin": [
   92.0,
   94.0
  ],
  "grab_roller": [
   100.0,
   100.0
  ],
  "handover_block": [
   50.0,
   74.0
  ],
  "handover_mic": [
   99.0,
   100.0
  ],
  "hanging_mug": [
   14.0,
   14.0
  ],
  "lift_pot": [
   99.0,
   100.0
  ],
  "move_can_pot": [
   67.0,
   78.0
  ],
  "move_pillbottle_pad": [
   48.0,
   64.0
  ],
  "move_playingcard_away": [
   87.0,
   94.0
  ],
  "move_stapler_pad": [
   17.0,
   74.0
  ],
  "open_laptop": [
   94.0,
   92.0
  ],
  "open_microwave": [
   93.0,
   98.0
  ],
  "pick_diverse_bottles": [
   59.0,
   56.0
  ],
  "pick_dual_bottles": [
   61.0,
   78.0
  ],
  "place_a2b_left": [
   71.0,
   82.0
  ],
  "place_a2b_right": [
   72.0,
   76.0
  ],
  "place_bread_basket": [
   63.0,
   76.0
  ],
  "place_bread_skillet": [
   72.0,
   82.0
  ],
  "place_burger_fries": [
   84.0,
   88.0
  ],
  "place_can_basket": [
   56.0,
   62.0
  ],
  "place_cans_plasticbox": [
   43.0,
   64.0
  ],
  "place_container_plate": [
   96.0,
   92.0
  ],
  "place_dual_shoes": [
   65.0,
   76.0
  ],
  "place_empty_cup": [
   96.0,
   96.0
  ],
  "place_fan": [
   71.0,
   78.0
  ],
  "place_mouse_pad": [
   32.0,
   70.0
  ],
  "place_object_basket": [
   68.0,
   88.0
  ],
  "place_object_scale": [
   74.0,
   92.0
  ],
  "place_object_stand": [
   92.0,
   94.0
  ],
  "place_phone_stand": [
   66.0,
   68.0
  ],
  "place_shoe": [
   77.0,
   88.0
  ],
  "press_stapler": [
   82.0,
   90.0
  ],
  "put_bottles_dustbin": [
   74.0,
   78.0
  ],
  "put_object_cabinet": [
   77.0,
   36.0
  ],
  "rotate_qrcode": [
   93.0,
   90.0
  ],
  "scan_object": [
   44.0,
   58.0
  ],
  "shake_bottle": [
   100.0,
   100.0
  ],
  "shake_bottle_horizontally": [
   100.0,
   100.0
  ],
  "stack_blocks_three": [
   49.0,
   56.0
  ],
  "stack_blocks_two": [
   91.0,
   100.0
  ],
  "stack_bowls_three": [
   71.0,
   70.0
  ],
  "stack_bowls_two": [
   93.0,
   98.0
  ],
  "stamp_seal": [
   62.0,
   68.0
  ],
  "turn_switch": [
   55.0,
   50.0
  ]
 },
 "Random": {
  "adjust_bottle": [
   95.0,
   96.0
  ],
  "beat_block_hammer": [
   12.0,
   44.0
  ],
  "blocks_ranking_rgb": [
   45.0,
   40.0
  ],
  "blocks_ranking_size": [
   15.0,
   22.0
  ],
  "click_alarmclock": [
   45.0,
   88.0
  ],
  "click_bell": [
   38.0,
   68.0
  ],
  "dump_bin_bigbin": [
   48.0,
   48.0
  ],
  "grab_roller": [
   100.0,
   98.0
  ],
  "handover_block": [
   14.0,
   16.0
  ],
  "handover_mic": [
   16.0,
   18.0
  ],
  "hanging_mug": [
   10.0,
   8.0
  ],
  "lift_pot": [
   32.0,
   42.0
  ],
  "move_can_pot": [
   14.0,
   28.0
  ],
  "move_pillbottle_pad": [
   19.0,
   42.0
  ],
  "move_playingcard_away": [
   72.0,
   74.0
  ],
  "move_stapler_pad": [
   13.0,
   28.0
  ],
  "open_laptop": [
   64.0,
   80.0
  ],
  "open_microwave": [
   53.0,
   74.0
  ],
  "pick_diverse_bottles": [
   37.0,
   46.0
  ],
  "pick_dual_bottles": [
   40.0,
   52.0
  ],
  "place_a2b_left": [
   41.0,
   56.0
  ],
  "place_a2b_right": [
   38.0,
   56.0
  ],
  "place_bread_basket": [
   50.0,
   56.0
  ],
  "place_bread_skillet": [
   46.0,
   40.0
  ],
  "place_burger_fries": [
   75.0,
   96.0
  ],
  "place_can_basket": [
   14.0,
   14.0
  ],
  "place_cans_plasticbox": [
   58.0,
   66.0
  ],
  "place_container_plate": [
   82.0,
   80.0
  ],
  "place_dual_shoes": [
   45.0,
   30.0
  ],
  "place_empty_cup": [
   55.0,
   68.0
  ],
  "place_fan": [
   34.0,
   52.0
  ],
  "place_mouse_pad": [
   29.0,
   46.0
  ],
  "place_object_basket": [
   30.0,
   44.0
  ],
  "place_object_scale": [
   39.0,
   58.0
  ],
  "place_object_stand": [
   53.0,
   56.0
  ],
  "place_phone_stand": [
   40.0,
   54.0
  ],
  "place_shoe": [
   51.0,
   84.0
  ],
  "press_stapler": [
   69.0,
   82.0
  ],
  "put_bottles_dustbin": [
   10.0,
   10.0
  ],
  "put_object_cabinet": [
   33.0,
   28.0
  ],
  "rotate_qrcode": [
   25.0,
   46.0
  ],
  "scan_object": [
   41.0,
   40.0
  ],
  "shake_bottle": [
   99.0,
   96.0
  ],
  "shake_bottle_horizontally": [
   98.0,
   98.0
  ],
  "stack_blocks_three": [
   12.0,
   20.0
  ],
  "stack_blocks_two": [
   45.0,
   58.0
  ],
  "stack_bowls_three": [
   59.0,
   64.0
  ],
  "stack_bowls_two": [
   75.0,
   84.0
  ],
  "stamp_seal": [
   28.0,
   34.0
  ],
  "turn_switch": [
   31.0,
   26.0
  ]
 }
};
