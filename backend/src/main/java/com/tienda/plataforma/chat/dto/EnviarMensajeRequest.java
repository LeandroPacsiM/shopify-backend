package com.tienda.plataforma.chat.dto;

public record EnviarMensajeRequest(String texto, String imagenBase64, String imagenMime) {
}
