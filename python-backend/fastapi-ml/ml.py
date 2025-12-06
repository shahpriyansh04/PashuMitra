import os
import tensorflow as tf
from tensorflow.keras.callbacks import ModelCheckpoint, EarlyStopping, ReduceLROnPlateau
from tensorflow import keras
from tensorflow.keras.models import Sequential
from tensorflow.keras.optimizers import Adam, Adamax
from tensorflow.keras.metrics import categorical_crossentropy
from tensorflow.keras.preprocessing.image import (
    ImageDataGenerator,
    load_img,
    img_to_array,
)
import numpy as np
from tensorflow.keras.layers import (
    Conv2D,
    MaxPooling2D,
    Flatten,
    Dense,
    Activation,
    Dropout,
    BatchNormalization,
)
from tensorflow.keras import regularizers


try:
    img_size = (224, 224)
    channels = 3
    img_shape = (img_size[0], img_size[1], channels)
    class_count = 10

    base_model = tf.keras.applications.efficientnet.EfficientNetB3(
        include_top=False, weights="imagenet", input_shape=img_shape, pooling="max"
    )

    base_model.trainable = True
    chick_base_model = tf.keras.applications.efficientnet.EfficientNetB3(
        include_top=False, weights="imagenet", input_shape=img_shape, pooling="max"
    )
    chick_base_model.trainable = False
    chick_model = Sequential(
        [
            chick_base_model,
            Dense(256, activation="relu"),
            Dropout(rate=0.45, seed=123),
            # Dense(class_count, activation="softmax"),
        ]
    )

    chick_model.compile(
        optimizer=Adamax(learning_rate=0.001),
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )

    # model.load_weights("pig.h5")
    chick_model.load_weights("chicken.h5")

    chick_model.summary()
    
    pig_model = Sequential(
        [
            base_model,
            Dense(256, activation="relu"),
            Dropout(rate=0.45, seed=123),
            Dense(class_count, activation="softmax"),
        ]
    )

    pig_model.compile(
        optimizer=Adamax(learning_rate=0.001),
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )

    # model.load_weights("pig.h5")
    pig_model.load_weights("pig.h5")

    pig_model.summary()

except OSError as e:
    print(f"Error loading model file: {e}")

