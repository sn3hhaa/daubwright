# Gallery

The pictures on the [front page](../README.md) were painted by the Daubwright engine, by following the Skill. These are their programs.

| Picture | Program |
|---|---|
| Umbrella Weather, wide | [`umbrella-weather-wide`](umbrella-weather-wide) |
| Umbrella Weather | [`umbrella-weather`](umbrella-weather) |
| Noon in the River | [`noon-in-the-river`](noon-in-the-river) |
| Goose on Duty | [`goose-on-duty`](goose-on-duty) |

To paint one yourself, start a new piece, put the program in it and save the picture:

```sh
node skills/daubwright/scripts/new-study.mjs ../umbrella-weather
cp gallery/umbrella-weather/*.js ../umbrella-weather/
node skills/daubwright/scripts/capture.mjs ../umbrella-weather --out ../umbrella-weather/picture.png
```

They were painted with an earlier build of engine 0.2.0, so small details can differ. Licence for the pictures: [CC BY 4.0](LICENSE).
