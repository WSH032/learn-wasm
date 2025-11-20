use std::thread::available_parallelism;

use futures::{channel::oneshot, future::join_all};
use wasm_bindgen::prelude::*;

macro_rules! console_log {
    ($($t:tt)*) => (::web_sys::console::log_1(&format_args!($($t)*).to_string().into()))
}

fn blocking_task() -> i32 {
    std::thread::sleep(std::time::Duration::from_millis(1000));
    1
}

#[wasm_bindgen(start)]
fn start() {
    console_error_panic_hook::set_once();
}

pub use wasm_bindgen_rayon::init_thread_pool;

#[wasm_bindgen]
pub async fn concurrent() -> i32 {
    let parallelism = available_parallelism().map(|n| n.get()).unwrap_or(16);

    let start_time = js_sys::Date::now();
    let mut join_set = Vec::with_capacity(parallelism);

    for _ in 0..parallelism {
        let (tx, rx) = oneshot::channel();
        rayon::spawn(move || {
            let ret = blocking_task();
            tx.send(ret).unwrap();
        });
        join_set.push(async { rx.await.unwrap() });
    }

    let ret = join_all(join_set).await.into_iter().sum();
    console_log!("consume time: {:?} ms", js_sys::Date::now() - start_time);
    ret
}
