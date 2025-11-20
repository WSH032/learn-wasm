use futures::channel::oneshot;
use js_sys::Uint8ClampedArray;
use rayon::prelude::*;
use wasm_bindgen::prelude::*;
use web_sys::ImageData;

macro_rules! console_log {
    ($($t:tt)*) => (::web_sys::console::log_1(&format_args!($($t)*).to_string().into()))
}

#[wasm_bindgen(start)]
fn start() {
    console_error_panic_hook::set_once();
}

pub use wasm_bindgen_rayon::init_thread_pool;

#[wasm_bindgen]
pub async fn render(object: JsValue) -> Result<ImageData, JsValue> {
    let scene: raytracer::scene::Scene = serde_wasm_bindgen::from_value(object)?;
    let height = scene.height;
    let width = scene.width;

    let (tx, rx) = oneshot::channel();
    rayon::spawn(move || {
        let pixels = (width * height) as usize;
        let mut rgba_data = vec![0; 4 * pixels];
        rgba_data
            .par_chunks_mut(4)
            .enumerate()
            .for_each(|(i, chunk)| {
                let i = i as u32;
                let x = i % width;
                let y = i / width;
                let ray = raytracer::Ray::create_prime(x, y, &scene);
                let result = raytracer::cast_ray(&scene, &ray, 0).to_rgba();
                chunk[0] = result.data[0];
                chunk[1] = result.data[1];
                chunk[2] = result.data[2];
                chunk[3] = result.data[3];
            });

        tx.send(rgba_data).unwrap();
    });

    let rgba_data = rx.await.unwrap();
    let array = Uint8ClampedArray::new_from_slice(&rgba_data);
    let image = ImageData::new_with_js_u8_clamped_array_and_sh(&array, width, height)?;
    Ok(image)
}
